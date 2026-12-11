# Thesora

Thesora is a research-paper workspace for uploading papers, reading them, and
asking grounded questions about their contents. Papers are visible to all
registered members; only the uploader can edit or delete them.

## Run locally

Requirements: Node.js 22.18+ or 24.11+, npm, PostgreSQL, and LibreOffice.
LibreOffice must be available as `soffice` on the backend host; set
`SOFFICE_PATH` if its executable is elsewhere.

1. Configure `thesora-backend/.env` using [`thesora-backend/.env.example`](./thesora-backend/.env.example).
2. From `thesora-backend/`, install dependencies and migrate the database:

   ```powershell
   npm ci
   npm run db:migrate -- --name init_thesora
   npm run db:generate
   npm run dev
   ```

3. In a separate terminal, from `frontend/`:

   ```powershell
   npm ci
   Copy-Item .env.example .env
   npm run dev
   ```

The frontend runs at `http://localhost:5173`; its `VITE_API_URL` is
`http://localhost:5000/api`. The backend's `CLIENT_URL` must be the frontend
origin, `http://localhost:5173`. See the [backend setup guide](./thesora-backend/README-CHATBOT.md).

Keep all backend secrets, including `GEMINI_API_KEY` and `JWT_SECRET`, out
of frontend environment files and source control.
