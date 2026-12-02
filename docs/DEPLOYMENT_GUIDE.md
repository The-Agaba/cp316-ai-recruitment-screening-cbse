# TalentScreen Deployment & Local Run Guide

TalentScreen is configured to run identically across **Local Development**, **Render + Vercel**, and **Any Docker Host / VPS**.

---

## Option A: Local Development (Zero Setup Required)

Local mode uses the Vite `/api` proxy (`frontend/vite.config.ts`) and local PostgreSQL (or embedded H2 if `--spring.profiles.active=postgres` is omitted).

1. Start PostgreSQL (optional if using installed PostgreSQL 16/18 locally):
   ```bash
   docker compose up -d postgres
   ```
2. Start Backend (`http://localhost:8080`):
   ```bash
   cd backend
   mvn spring-boot:run "-Dspring-boot.run.profiles=postgres"
   ```
3. Start Frontend (`http://localhost:5173`):
   ```bash
   cd frontend
   npm install
   npm run dev -- --host
   ```
   - `frontend/.env` is not needed locally because `frontend/src/api.ts` defaults to `/api` and Vite proxies `/api/*` to `http://localhost:8080`.
   - Embedded GreenMail captures local test emails on `127.0.0.1:3025`.

---

## Option B: Render (Backend + PostgreSQL) + Vercel (Frontend PWA)

### Step 1: Deploy Backend + PostgreSQL on Render
1. Push your repository to GitHub.
2. In Render Dashboard, select **New -> Blueprint** and choose this repository (`render.yaml` is detected automatically).
3. Render provisions:
   - `talentscreen-db` (managed PostgreSQL `recruitdb`)
   - `talentscreen-api` (Docker web service using `backend/Dockerfile` with native Tesseract OCR + dynamic `$PORT` + `DATABASE_URL` auto-parsing)
4. Fill in the prompted `sync: false` environment variables on `talentscreen-api`:
   - `SPRING_MAIL_USERNAME`: your Gmail or SMTP username
   - `SPRING_MAIL_PASSWORD`: your 16-character Gmail App Password or SMTP secret
   - `APP_MAIL_FROM`: sender address shown on candidate emails
   - `APP_FRONTEND_URL`: temporary placeholder (update with exact Vercel URL in Step 3)
5. Once live, confirm `https://<your-render-service>.onrender.com/api/health` returns `{"status":"UP"}`.

*(Note on Render Free Tier: free Render web services spin down after 15 minutes of inactivity and take ~30-50s on the first cold request.)*

### Step 2: Deploy Frontend PWA on Vercel
1. In Vercel Dashboard, import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api`
4. Click **Deploy** (`frontend/vercel.json` handles SPA routing for `/jobs`, `/candidates/:id`, `/resumes/:id`, `/verify-email`, and PWA `sw.js` headers automatically).

### Step 3: Cross-Link Origins
1. Copy your deployed Vercel URL (for example, `https://talentscreen.vercel.app`, with no trailing slash).
2. In Render Dashboard -> `talentscreen-api` -> **Environment**, update:
   - `APP_FRONTEND_URL` = `https://talentscreen.vercel.app`
   - `APP_CORS_ALLOWED_ORIGINS` = `https://talentscreen.vercel.app,https://*.vercel.app`
3. Trigger a manual restart / redeploy once so verification email links and CORS point to your live Vercel URL.

---

## Option C: Run Anywhere via Docker Compose (Full Stack)

Run PostgreSQL + Spring Boot + Nginx React PWA on any Linux/Windows host with Docker:

```bash
docker compose --profile full up --build -d
```

- Frontend PWA (Nginx reverse-proxying `/api/` to backend): `http://localhost:3000`
- Backend REST API: `http://localhost:8080/api/health`
- Stop cleanly: `docker compose --profile full down`
