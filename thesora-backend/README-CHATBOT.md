# Thesora chatbot backend

Adds the AI chat to your Express + Prisma backend. It matches the contract the frontend already uses.

## How it works

1. **Upload:** after a paper is saved, `processPaper(paper.id)` reads the PDF, splits the text into
   small pieces (each keeps its page number), and stores them. Status goes PENDING/PROCESSING to READY (or FAILED).
2. **Question:** `POST /api/papers/:id/chat` decides what the AI should read.
   - Short paper (under about 150,000 characters): the **whole paper** is sent. Most accurate.
   - Long paper: the opening, the best keyword matches, and, for broad questions like "summarize", a spread
     of sections are sent.
3. **Answer:** the AI is told to answer only from the paper and to cite pages like `[p. 4]`.
   The server turns those into `sources` (page + the best matching sentence). Page numbers the AI
   was never shown are dropped, so a made-up page can never reach the user.
4. **Saved:** the question and answer are stored together, only after the AI answers. A failed
   request leaves nothing behind, so the frontend's "Try again" never creates duplicates.

The AI key stays on the server. Users can only see their own papers and chats. Each user is limited to
15 questions a minute to protect your bill.

## Install

1. Copy the `src/` and `scripts/` folders into your backend (merge with your own `src/`).
   Your backend must use ES modules (`"type": "module"` in package.json) and Node 20.16+ (tested on 22).
2. Install the packages (express, dotenv and prisma you already have):
   ```bash
   npm install @anthropic-ai/sdk pdfjs-dist zod express-rate-limit
   ```
3. Open `prisma-additions.prisma` and follow its two steps, then:
   ```bash
   npx prisma migrate dev --name add_chatbot
   ```
4. Add the lines from `env-additions.txt` to your `.env`, with your real key.
5. Make the **four edits** below.
6. Prepare papers you uploaded earlier:
   ```bash
   node scripts/reprocess-papers.js
   ```

## The four edits

**A. `src/lib/db.js`:** make it import YOUR Prisma client (see the comment in the file).

**B. `src/routes/chatRoutes.js`:** change the `requireAuth` import to your own auth middleware.
It must set `req.user.id`.

**C. Mount the routes** in your `app.js` / `server.js`, **before** any catch-all 404 handler:
```js
import chatRoutes from "./routes/chatRoutes.js";
app.use("/api", chatRoutes);
```

**D. Process each upload.** In your upload controller, right after the paper is created, add one line.
Do not `await` it, so the upload answers immediately:
```js
import { processPaper } from "../services/processingService.js";
// ...
processPaper(paper.id).catch(console.error);
```

## What this assumes about your Paper model

| Needed | Assumed name | If yours differs, change |
|---|---|---|
| Owner of the paper | `userId` | `conversationService.js` (the `userId` filters) |
| PDF location on disk | `filePath` | `src/lib/paperFile.js` (also the place to support S3 / Cloudinary) |
| Status text | `status` with PENDING, PROCESSING, READY, FAILED | `PAPER_STATUS` in `src/config/ai.js` |
| Title | `title` | `conversationService.js` |

If `status` is a Prisma enum, make sure it has those four values.

## Endpoints

| Method and path | Purpose |
|---|---|
| `POST /api/papers/:id/chat` | Ask a question. Body `{ message, conversationId? }`. Returns `{ answer, sources, conversationId }` |
| `GET /api/papers/:id/conversations` | Past conversations for a paper |
| `POST /api/conversations` | Create an empty conversation `{ paperId, title? }` |
| `GET /api/conversations/:id` | One conversation |
| `GET /api/conversations/:id/messages` | Its messages |
| `DELETE /api/conversations/:id` | Delete it and its messages |

## Troubleshooting

- **Paper stays PROCESSING forever:** the server restarted mid-processing. Run `node scripts/reprocess-papers.js`.
- **Paper goes FAILED:** the server log says why. Common causes: a scanned PDF with no text (needs OCR),
  a wrong `filePath`, or a file over the page limit.
- **503 "AI assistant is not set up":** `ANTHROPIC_API_KEY` is missing from `.env`, or the server was not restarted.
- **502 "could not sign in":** the key is wrong or has no credit. Check the Anthropic console.
- **Answers lack page references:** the paper was processed but the AI did not cite. Rare; try again.
- **Cost:** the whole paper is sent with each question (cached by the AI service, so repeats are cheaper).
  Use `ANTHROPIC_MODEL=claude-haiku-5-5` to cut the cost a lot.
