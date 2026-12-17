# Deploying IndiaCompanion Frontend & Backend on Vercel

This repository is structured as a monorepo with two Vercel projects from `https://github.com/shivamthakur12012-cmyk/tourist`:

- **`backend/`** → Serverless Express API (`backend/api/index.js` + `backend/vercel.json`)
- **`frontend/`** → React + Vite SPA (`frontend/vercel.json`)

---

## Step 1 — Allow Vercel in MongoDB Atlas
1. Open **MongoDB Atlas → Security → Network Access**.
2. Click **Add IP Address → Allow Access from Anywhere (`0.0.0.0/0`)** (required because Vercel Serverless Functions use dynamic IP addresses).
3. Copy your `mongodb+srv://...` connection string with your database username & password.

---

## Step 2 — Deploy the Backend on Vercel (`backend`)
1. Go to **Vercel → Add New → Project** and import **`shivamthakur12012-cmyk/tourist`**.
2. Configure:
   - **Project Name:** `indiacompanion-api` (or any name)
   - **Root Directory:** click **Edit** and select **`backend`**
   - **Framework Preset:** `Other`
3. Add **Environment Variables** in Vercel:
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = strong random 32+ character string
   - `JWT_REFRESH_SECRET` = another strong random 32+ character string
   - `ENCRYPTION_KEY` = exact 32-character secret for passport field encryption
   - `CLIENT_URL` = temporary `http://localhost:5173` (update after Step 3 with your live frontend URL, e.g. `https://your-frontend.vercel.app`)
   - `DEFAULT_TAX_RATE` = `0.18`
   - `DEFAULT_CURRENCY` = `USD`
   - *(Optional)* `GOOGLE_SHEET_ID`, `GOOGLE_SHEET_TAB`, `GOOGLE_SHEETS_WEBHOOK_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SMTP_*`, `TWILIO_*`
4. Click **Deploy**.
5. Copy the deployed backend URL (e.g. `https://indiacompanion-api.vercel.app`) and verify `/api/health` returns `{ "success": true, "status": "healthy" }`.
   - On the very first cold start against an empty MongoDB Atlas cluster, `backend/api/index.js` automatically seeds the 3 Official Services (`Economic Package`, `Professional Package`, `Premium Luxury Package`), sample hotels, verified guides, and vehicles.

---

## Step 3 — Deploy the Frontend on Vercel (`frontend`)
1. Go to **Vercel → Add New → Project** and import **`shivamthakur12012-cmyk/tourist`** a second time.
2. Configure:
   - **Project Name:** `indiacompanion`
   - **Root Directory:** click **Edit** and select **`frontend`**
   - **Framework Preset:** `Vite` (Build Command: `npm run build`, Output Directory: `dist`)
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://indiacompanion-api.vercel.app/api` *(replace with your Step 2 backend URL)*
4. Click **Deploy**.

---

## Step 4 — Connect CORS Between Frontend & Backend
1. Copy your deployed frontend URL from Step 3 (e.g. `https://indiacompanion.vercel.app`).
2. Open your **Backend Vercel Project → Settings → Environment Variables**.
3. Update `CLIENT_URL` to your exact frontend URL (you can list multiple comma-separated URLs, e.g. `https://indiacompanion.vercel.app,http://localhost:5173`).
4. Trigger **Redeploy** on the backend project so CORS picks up the updated `CLIENT_URL`.

---

## Important Vercel Serverless Notes
- **WebSockets (`Socket.IO`):** Vercel Serverless Functions do not maintain persistent WebSocket connections. In production on Vercel (`NODE_ENV=production` without `VITE_SOCKET_URL`), `AuthContext.jsx` cleanly skips Socket.IO connection attempts while all REST APIs (booking, auth, OTP, payments, itinerary, SOS, admin dashboard, leads) work normally. If you later need continuous live Socket.IO GPS streaming, host `backend/` on a persistent Node host (e.g., Render, Railway, or Fly.io) and set `VITE_SOCKET_URL` on the frontend.
- **File Uploads (`POST /api/uploads`):** In Vercel serverless, `/tmp/uploads` is used as a temporary writable directory because the deployment bundle is read-only. Files in `/tmp` are ephemeral across cold starts; configure cloud object storage (S3, Cloudinary, or Vercel Blob) before relying on uploaded complaint evidence in long-term production.
