# Thesora frontend

React + Vite client for the Thesora API in `../thesora-backend/`.

## Local development

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

The app runs at `http://localhost:5173`. `VITE_API_URL` must point to the API
base URL, normally `http://localhost:5000/api`. The backend `CLIENT_URL` is
the frontend origin (`http://localhost:5173`) and must allow credentialed
requests for the authentication cookie.

Never put an AI key or other secret in a Vite environment variable; Vite
variables are exposed to the browser.
