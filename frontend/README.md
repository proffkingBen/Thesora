# Thesora

Thesora (thesis + aura) is a study space for research papers: upload PDFs, read them in the browser,
and ask an AI assistant questions about them. This is the React frontend. The backend (Node, Express,
PostgreSQL, Prisma) lives in a separate project.

## Getting started

```bash
npm install
cp .env.example .env     # then edit VITE_API_URL if your backend is elsewhere
npm run dev
```

The app runs at http://localhost:5173. Start the backend first so login and papers work.

## Environment variables

| Name | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL of the backend REST API |

Never put secrets or AI keys in the frontend. Anything in a Vite build is public.

## Backend requirements

- CORS must allow this site with credentials:
  `app.use(cors({ origin: "http://localhost:5173", credentials: true }))`
- Authentication uses cookies (`withCredentials: true` in `src/services/api.js`).
- Where the backend's field names or response shapes differ from what the frontend expects, change
  them in one place: `src/services/authService.js`, `paperService.js`, or `chatService.js`.

## Project structure

```
src/
  components/   reusable UI (common, layout, papers, chat)
  pages/        one folder per feature (auth, dashboard, papers, chat, settings)
  hooks/        reusable logic (useAuth, usePapers, usePaper, usePdfFile, useDebounce)
  services/     all backend calls (api, auth, papers, chat)
  context/      shared state (AuthContext)
  utils/        helpers (formatters, schemas, status options)
  routes/       route map and route guards
```

## Scripts

- `npm run dev` starts the dev server
- `npm run build` creates the production build in `dist/`
- `npm run preview` previews the production build locally

## Deploying

1. Set `VITE_API_URL` to your live backend URL in the host's environment settings.
2. Run `npm run build` and publish the `dist/` folder.
3. Single-page apps need every path to serve `index.html`. `vercel.json` (Vercel) and
   `public/_redirects` (Netlify) already do this.
4. On the backend, update the CORS `origin` to your live site address.
