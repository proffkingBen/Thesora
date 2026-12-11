require("dotenv").config();

const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const { Pool } = require("pg");

const app = express();
const port = Number(process.env.PORT || 5000);
const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  console.error("JWT_SECRET is required");
  process.exit(1);
}

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: clientUrl, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

const uploadsDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null;
let databaseAvailable = false;

const memory = {
  users: new Map(),
  papers: new Map(),
  conversations: new Map(),
  messages: new Map(),
};

async function initializeDatabase() {
  if (!pool) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS papers (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        author TEXT,
        abstract TEXT,
        publication_year INTEGER,
        tags TEXT[] NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'READY',
        file_name TEXT NOT NULL,
        file_path TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS conversations (
        id UUID PRIMARY KEY,
        paper_id UUID NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY,
        conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        sources JSONB NOT NULL DEFAULT '[]',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    databaseAvailable = true;
  } catch (error) {
    console.warn(`PostgreSQL unavailable; using in-memory fallback: ${error.message}`);
  }
}

function setAuthCookie(res, token) {
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 24 * 60 * 60 * 1000,
  });
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name ?? row.fullName,
    email: row.email,
  };
}

function publicPaper(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    abstract: row.abstract,
    year: row.publication_year ?? row.publicationYear ?? null,
    tags: row.tags ?? [],
    status: row.status ?? "READY",
    createdAt: row.created_at ?? row.createdAt,
  };
}

async function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ message: "Unauthorized" });
  try {
    req.user = jwt.verify(token, jwtSecret);
    return next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
}

async function extractPdfPages(filePath) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const buffer = await fs.promises.readFile(filePath);
  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  }).promise;

  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .filter((item) => typeof item.str === "string")
      .map((item) => item.str)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    pages.push({ page: pageNumber, text });
  }
  return pages;
}

function buildGeminiContext(pages) {
  const budget = Number.parseInt(process.env.AI_EXCERPT_CHAR_BUDGET || "60000", 10);
  const sections = pages
    .filter((page) => page.text)
    .map((page) => `[Page ${page.page}]\n${page.text}`);
  let text = sections.join("\n\n");
  if (text.length > budget) {
    text = `${text.slice(0, budget)}\n\n[Text truncated after ${budget} characters.]`;
  }
  return { text, pages };
}

function buildSources(answer, pages) {
  const citedPages = [...new Set(
    [...answer.matchAll(/\[p(?:age)?\.?\s*(\d+)\]/gi)]
      .map((match) => Number(match[1]))
      .filter((page) => Number.isInteger(page) && page > 0),
  )];

  return citedPages
    .map((pageNumber) => {
      const page = pages.find((item) => item.page === pageNumber);
      if (!page?.text) return null;
      return {
        page: pageNumber,
        text: page.text.length > 320 ? `${page.text.slice(0, 317).trim()}...` : page.text,
      };
    })
    .filter(Boolean);
}

async function askGemini({ title, paperText, history, question }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const error = new Error("The Gemini AI assistant is not configured on the server.");
    error.statusCode = 503;
    throw error;
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const contents = history.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));
  contents.push({ role: "user", parts: [{ text: question }] });

  const systemInstruction = {
    parts: [{
      text:
        "You are Thesora, an assistant that answers questions about one academic paper. " +
        "Answer only from the supplied paper text. Do not invent facts or page numbers. " +
        "When a fact comes from a page, cite it like [p. 4]. " +
        "If the answer is not supported by the paper, say that the paper does not provide enough information.\n\n" +
        `Paper title: ${title}\n\n` +
        `Paper text:\n${paperText}`,
    }],
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction,
        contents,
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: Number.parseInt(process.env.AI_MAX_OUTPUT_TOKENS || "1200", 10),
        },
      }),
    },
  );

  const body = await response.json();
  if (!response.ok) {
    console.error("[gemini] request failed:", response.status, body?.error?.message || "");
    const error = new Error(
      response.status === 429
        ? "The AI assistant is busy right now. Please try again in a moment."
        : "The AI assistant could not answer that. Please try again.",
    );
    error.statusCode = response.status === 429 ? 429 : 502;
    throw error;
  }

  const answer = body?.candidates?.[0]?.content?.parts
    ?.filter((part) => typeof part.text === "string")
    .map((part) => part.text)
    .join("\n")
    .trim();
  if (!answer) {
    const error = new Error("The AI assistant returned an empty answer.");
    error.statusCode = 502;
    throw error;
  }
  return answer;
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", database: databaseAvailable ? "postgres" : "memory" });
});

app.post("/api/auth/register", async (req, res) => {
  const fullName = String(req.body.fullName || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (!fullName || !email || password.length < 8) {
    return res.status(400).json({ message: "Name, email, and an 8-character password are required" });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  if (databaseAvailable) {
    try {
      const result = await pool.query(
        `INSERT INTO users (id, full_name, email, password_hash)
         VALUES ($1, $2, $3, $4) RETURNING id, full_name, email`,
        [crypto.randomUUID(), fullName, email, passwordHash],
      );
      return res.status(201).json({ user: publicUser(result.rows[0]) });
    } catch (error) {
      if (error.code === "23505") return res.status(409).json({ message: "Email is already registered" });
      throw error;
    }
  }

  if ([...memory.users.values()].some((user) => user.email === email)) {
    return res.status(409).json({ message: "Email is already registered" });
  }
  const user = { id: crypto.randomUUID(), fullName, email, passwordHash };
  memory.users.set(user.id, user);
  return res.status(201).json({ user: publicUser({ ...user, full_name: fullName }) });
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  let user;

  if (databaseAvailable) {
    const result = await pool.query(
      "SELECT id, full_name, email, password_hash FROM users WHERE email = $1",
      [email],
    );
    user = result.rows[0];
  } else {
    user = [...memory.users.values()].find((candidate) => candidate.email === email);
    if (user) user = { ...user, full_name: user.fullName, password_hash: user.passwordHash };
  }

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  const token = jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
  setAuthCookie(res, token);
  return res.json({ user: publicUser(user) });
});

app.post("/api/auth/logout", (_req, res) => {
  res.clearCookie("token", { httpOnly: true, sameSite: "lax" });
  res.json({ message: "Logged out" });
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  if (databaseAvailable) {
    const result = await pool.query("SELECT id, full_name, email FROM users WHERE id = $1", [req.user.sub]);
    return res.json({ user: publicUser(result.rows[0]) });
  }
  const user = memory.users.get(req.user.sub);
  return res.json({ user: user ? publicUser({ ...user, full_name: user.fullName }) : null });
});

app.patch("/api/auth/me", requireAuth, async (req, res) => {
  const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : "";
  if (fullName.length < 2) {
    return res.status(400).json({ message: "Enter your full name" });
  }

  if (databaseAvailable) {
    const result = await pool.query(
      "UPDATE users SET full_name = $1 WHERE id = $2 RETURNING id, full_name, email",
      [fullName, req.user.sub],
    );
    if (!result.rows[0]) return res.status(404).json({ message: "User not found" });
    return res.json({ user: publicUser(result.rows[0]) });
  }

  const user = memory.users.get(req.user.sub);
  if (!user) return res.status(404).json({ message: "User not found" });
  user.fullName = fullName;
  return res.json({ user: publicUser({ ...user, full_name: fullName }) });
});

app.patch("/api/auth/password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (
    typeof currentPassword !== "string" ||
    typeof newPassword !== "string" ||
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    return res.status(400).json({ message: "Use a new password of 8 to 72 bytes" });
  }

  let user;
  if (databaseAvailable) {
    const result = await pool.query(
      "SELECT id, password_hash FROM users WHERE id = $1",
      [req.user.sub],
    );
    user = result.rows[0];
  } else {
    const storedUser = memory.users.get(req.user.sub);
    if (storedUser) user = { id: storedUser.id, password_hash: storedUser.passwordHash };
  }

  if (!user) return res.status(404).json({ message: "User not found" });
  if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
    return res.status(400).json({ message: "Your current password is incorrect" });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  if (databaseAvailable) {
    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, user.id]);
  } else {
    memory.users.get(user.id).passwordHash = passwordHash;
  }

  return res.json({ message: "Password updated" });
});

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}-${file.originalname}`),
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf")) {
      callback(null, true);
    } else {
      callback(new Error("Only PDF files are allowed"));
    }
  },
});

app.get("/api/papers", requireAuth, async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const offset = (page - 1) * limit;
  const search = String(req.query.search || "").trim();

  if (databaseAvailable) {
    const values = [req.user.sub, limit, offset];
    const searchClause = search ? "AND (title ILIKE $4 OR author ILIKE $4)" : "";
    if (search) values.push(`%${search}%`);
    const result = await pool.query(
      `SELECT * FROM papers WHERE user_id = $1 ${searchClause}
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      values,
    );
    const count = await pool.query(
      `SELECT COUNT(*)::int AS total FROM papers WHERE user_id = $1 ${searchClause}`,
      search ? [req.user.sub, `%${search}%`] : [req.user.sub],
    );
    const total = count.rows[0].total;
    return res.json({
      papers: result.rows.map(publicPaper),
      pagination: { total, totalPages: Math.max(1, Math.ceil(total / limit)), page, limit },
    });
  }

  let papers = [...memory.papers.values()].filter((paper) => paper.userId === req.user.sub);
  if (search) {
    const needle = search.toLowerCase();
    papers = papers.filter((paper) =>
      paper.title.toLowerCase().includes(needle) || String(paper.author || "").toLowerCase().includes(needle),
    );
  }
  const total = papers.length;
  const paginated = papers.slice(offset, offset + limit);
  return res.json({
    papers: paginated.map(publicPaper),
    pagination: { total, totalPages: Math.max(1, Math.ceil(total / limit)), page, limit },
  });
});

app.post("/api/papers", requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "A PDF file is required" });
  const tags = String(req.body.tags || "").split(",").map((tag) => tag.trim()).filter(Boolean);
  const year = req.body.publicationYear ? Number(req.body.publicationYear) : null;
  const paper = {
    id: crypto.randomUUID(),
    userId: req.user.sub,
    title: String(req.body.title || req.file.originalname).trim(),
    author: req.body.author || null,
    abstract: req.body.abstract || null,
    publicationYear: Number.isFinite(year) ? year : null,
    tags,
    status: "READY",
    fileName: req.file.originalname,
    filePath: req.file.path,
    createdAt: new Date().toISOString(),
  };

  if (databaseAvailable) {
    const result = await pool.query(
      `INSERT INTO papers
       (id, user_id, title, author, abstract, publication_year, tags, status, file_name, file_path)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [paper.id, paper.userId, paper.title, paper.author, paper.abstract, paper.publicationYear,
        paper.tags, paper.status, paper.fileName, paper.filePath],
    );
    return res.status(201).json({ paper: publicPaper(result.rows[0]) });
  }
  memory.papers.set(paper.id, paper);
  return res.status(201).json({ paper: publicPaper(paper) });
});

async function getOwnedPaper(req) {
  if (databaseAvailable) {
    const result = await pool.query("SELECT * FROM papers WHERE id = $1 AND user_id = $2", [req.params.id, req.user.sub]);
    return result.rows[0] || null;
  }
  const paper = memory.papers.get(req.params.id);
  return paper?.userId === req.user.sub ? paper : null;
}

app.get("/api/papers/:id", requireAuth, async (req, res) => {
  const paper = await getOwnedPaper(req);
  return paper ? res.json({ paper: publicPaper(paper) }) : res.status(404).json({ message: "Paper not found" });
});

app.patch("/api/papers/:id", requireAuth, async (req, res) => {
  const existing = await getOwnedPaper(req);
  if (!existing) return res.status(404).json({ message: "Paper not found" });
  const values = {
    title: req.body.title ?? existing.title,
    author: req.body.author ?? existing.author,
    abstract: req.body.abstract ?? existing.abstract,
    publicationYear: req.body.publicationYear ?? existing.publication_year ?? existing.publicationYear ?? null,
  };
  const year = values.publicationYear ? Number(values.publicationYear) : null;
  if (databaseAvailable) {
    const result = await pool.query(
      `UPDATE papers SET title=$1, author=$2, abstract=$3, publication_year=$4
       WHERE id=$5 AND user_id=$6 RETURNING *`,
      [values.title, values.author, values.abstract, Number.isFinite(year) ? year : null, req.params.id, req.user.sub],
    );
    return res.json({ paper: publicPaper(result.rows[0]) });
  }
  Object.assign(existing, {
    title: values.title,
    author: values.author,
    abstract: values.abstract,
    publicationYear: Number.isFinite(year) ? year : null,
  });
  return res.json({ paper: publicPaper(existing) });
});

app.delete("/api/papers/:id", requireAuth, async (req, res) => {
  const paper = await getOwnedPaper(req);
  if (!paper) return res.status(404).json({ message: "Paper not found" });
  if (databaseAvailable) await pool.query("DELETE FROM papers WHERE id=$1 AND user_id=$2", [req.params.id, req.user.sub]);
  else memory.papers.delete(req.params.id);
  if (paper.file_path || paper.filePath) fs.unlink(paper.file_path || paper.filePath, () => {});
  res.status(204).end();
});

app.get("/api/papers/:id/download", requireAuth, async (req, res) => {
  const paper = await getOwnedPaper(req);
  if (!paper) return res.status(404).json({ message: "Paper not found" });
  res.download(paper.file_path || paper.filePath, paper.file_name || paper.fileName);
});

app.get("/api/papers/:id/conversations", requireAuth, async (req, res) => {
  const paper = await getOwnedPaper(req);
  if (!paper) return res.status(404).json({ message: "Paper not found" });
  if (databaseAvailable) {
    const result = await pool.query(
      "SELECT id, created_at FROM conversations WHERE paper_id=$1 AND user_id=$2 ORDER BY created_at DESC",
      [req.params.id, req.user.sub],
    );
    return res.json({ conversations: result.rows });
  }
  const conversations = [...memory.conversations.values()]
    .filter((conversation) => conversation.paperId === req.params.id && conversation.userId === req.user.sub)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return res.json({ conversations });
});

app.get("/api/conversations/:id/messages", requireAuth, async (req, res) => {
  if (databaseAvailable) {
    const result = await pool.query(
      `SELECT m.* FROM messages m
       JOIN conversations c ON c.id=m.conversation_id
       WHERE m.conversation_id=$1 AND c.user_id=$2 ORDER BY m.created_at ASC`,
      [req.params.id, req.user.sub],
    );
    return res.json({ messages: result.rows.map((row) => ({
      id: row.id, role: row.role, content: row.content, sources: row.sources, createdAt: row.created_at,
    })) });
  }
  const conversation = memory.conversations.get(req.params.id);
  if (!conversation || conversation.userId !== req.user.sub) {
    return res.status(404).json({ message: "Conversation not found" });
  }
  const messages = [...memory.messages.values()].filter((message) => message.conversationId === req.params.id);
  return res.json({ messages });
});

app.post("/api/papers/:id/chat", requireAuth, async (req, res) => {
  const paper = await getOwnedPaper(req);
  if (!paper) return res.status(404).json({ message: "Paper not found" });
  const message = String(req.body.message || "").trim();
  if (!message) return res.status(400).json({ message: "Message is required" });

  let conversationId = req.body.conversationId;
  try {
    const filePath = paper.file_path || paper.filePath;
    if (!filePath) return res.status(409).json({ message: "This paper has no stored PDF file." });

    const pages = await extractPdfPages(filePath);
    const context = buildGeminiContext(pages);
    if (!context.text) return res.status(409).json({ message: "No readable text was found in this PDF." });

    let history = [];
    if (databaseAvailable) {
      if (conversationId) {
        const owned = await pool.query(
          "SELECT id FROM conversations WHERE id=$1 AND paper_id=$2 AND user_id=$3",
          [conversationId, req.params.id, req.user.sub],
        );
        if (!owned.rows[0]) conversationId = null;
      }
      if (!conversationId) {
        conversationId = crypto.randomUUID();
        await pool.query(
          "INSERT INTO conversations (id,paper_id,user_id) VALUES ($1,$2,$3)",
          [conversationId, req.params.id, req.user.sub],
        );
      }
      const recent = await pool.query(
        `SELECT role, content FROM messages
         WHERE conversation_id=$1
         ORDER BY created_at DESC
         LIMIT 10`,
        [conversationId],
      );
      history = recent.rows.reverse();
    } else {
      if (!conversationId || !memory.conversations.has(conversationId)) {
        conversationId = crypto.randomUUID();
        memory.conversations.set(conversationId, {
          id: conversationId,
          paperId: req.params.id,
          userId: req.user.sub,
          createdAt: new Date().toISOString(),
        });
      }
      history = [...memory.messages.values()]
        .filter((item) => item.conversationId === conversationId)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        .slice(-10)
        .map((item) => ({ role: item.role, content: item.content }));
    }

    const historyForGemini = history.slice(-10);
    const answer = await askGemini({
      title: paper.title,
      paperText: context.text,
      history: historyForGemini,
      question: message,
    });
    const sources = buildSources(answer, pages);

    if (databaseAvailable) {
      await pool.query(
        "INSERT INTO messages (id,conversation_id,role,content,sources) VALUES ($1,$2,'user',$3,$4)",
        [crypto.randomUUID(), conversationId, message, JSON.stringify([])],
      );
      await pool.query(
        "INSERT INTO messages (id,conversation_id,role,content,sources) VALUES ($1,$2,'assistant',$3,$4)",
        [crypto.randomUUID(), conversationId, answer, JSON.stringify(sources)],
      );
    } else {
      const now = new Date().toISOString();
      memory.messages.set(crypto.randomUUID(), {
        id: crypto.randomUUID(), conversationId, role: "user", content: message, sources: [], createdAt: now,
      });
      memory.messages.set(crypto.randomUUID(), {
        id: crypto.randomUUID(), conversationId, role: "assistant", content: answer, sources,
        createdAt: new Date(Date.now() + 1).toISOString(),
      });
    }

    return res.json({ data: { answer, sources, conversationId } });
  } catch (error) {
    const status = error.statusCode || 500;
    if (status === 500) console.error("[chat]", error);
    return res.status(status).json({
      message: status === 500 ? "Something went wrong while answering your question." : error.message,
    });
  }
});

app.delete("/api/conversations/:id", requireAuth, async (req, res) => {
  if (databaseAvailable) {
    const owned = await pool.query(
      "DELETE FROM conversations WHERE id=$1 AND user_id=$2 RETURNING id",
      [req.params.id, req.user.sub],
    );
    return owned.rows[0] ? res.status(204).end() : res.status(404).json({ message: "Conversation not found" });
  }
  const conversation = memory.conversations.get(req.params.id);
  if (!conversation || conversation.userId !== req.user.sub) {
    return res.status(404).json({ message: "Conversation not found" });
  }
  memory.conversations.delete(req.params.id);
  for (const [id, message] of memory.messages) {
    if (message.conversationId === req.params.id) memory.messages.delete(id);
  }
  return res.status(204).end();
});

app.use((error, _req, res, _next) => {
  console.error(error);
  const status = error instanceof multer.MulterError || error.message?.includes("Only PDF") ? 400 : 500;
  res.status(status).json({ message: status === 400 ? error.message : "Internal server error" });
});

async function start() {
  await initializeDatabase();
  app.listen(port, () => {
    console.log(`Thesora backend listening on http://localhost:${port}`);
    console.log(`Gemini model: ${process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"}`);
  });
}

start();
