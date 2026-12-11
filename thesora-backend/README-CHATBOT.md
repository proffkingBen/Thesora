# Thesora backend

The modular Express application in `src/app.js` is the backend. `src/server.js`
only loads environment variables and starts that application. PostgreSQL access
uses the Prisma client in `src/lib/prisma.js`.

## Requirements and setup

Use Node.js 22.18+ or 24.11+, npm, and PostgreSQL. From `thesora-backend/`:

```powershell
npm ci
Copy-Item .env.example .env
```

Set the environment values in `.env`; `.env.example` is the canonical list of
required backend variables. Never put the AI key in the frontend or commit `.env`.
The frontend's `VITE_API_URL` points to `http://localhost:5000/api`, while
`CLIENT_URL` is the browser origin `http://localhost:5173` used for credentialed
CORS requests.

Run the schema migration, generate the client, then start the server:

```powershell
npm run db:migrate -- --name init_thesora
npm run db:generate
npm run dev
```

The API listens on port 5000 by default. From `frontend/`, run `npm ci` and
`npm run dev`; the UI is served at `http://localhost:5173`.

## Upload and AI flow

`POST /api/papers` saves an authenticated PDF, DOCX, PPT/PPTX, TXT, or Markdown
file in `uploads/`. Non-PDF files are converted to a PDF preview with LibreOffice;
the original remains available for download. Papers are visible to all registered
members, while only their uploader can edit or delete them. Uploads require a
unit code or name so papers can be found by course. Install LibreOffice on the
backend host and make `soffice` available on `PATH`, or set `SOFFICE_PATH` to
its executable. The API creates a `PENDING` paper record and starts `processPaper`
in the background. Extracted PDF text is stored as page-aware chunks. A paper
becomes `READY` when extraction succeeds, or `FAILED` when it cannot be
processed. To retry old, failed, or unprocessed papers:

Run the backend and LibreOffice under a restricted service account or container.
Conversion is time-limited, and LibreOffice does not inherit backend secrets.

```powershell
npm run reprocess
```

The chat routes retrieve relevant chunks and call Anthropic using
`GEMINI_API_KEY` and optional `GEMINI_MODEL`. Set a valid Gemini key in the backend `.env`.
Papers are visible to all registered members; conversations remain private to
the member who created them.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/auth/me`, `PATCH /api/auth/me`, `PATCH /api/auth/password`
- `GET/POST /api/papers`, `GET/PATCH/DELETE /api/papers/:id`
- `GET /api/papers/:id/download`
- `POST /api/papers/:id/chat`
- `GET /api/papers/:id/conversations`
- `GET /api/conversations/:id/messages`, `DELETE /api/conversations/:id`

Protected endpoints use an HTTP-only `token` cookie. Errors use the shape
`{ "message": "..." }`.
