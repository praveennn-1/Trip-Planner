# Deployment Guide: Vercel + Render/Railway + MongoDB Atlas + Upstash Redis

## 1. Provision Infrastructure
1. **MongoDB Atlas:** Create an M0/M10 cluster, configure network access, and copy `MONGODB_URI`.
2. **Upstash Redis:** Create a Redis instance and copy the `rediss://` TLS URL (`REDIS_URL`).
3. **Google Gemini API Key:** Generate `GEMINI_API_KEY` in Google AI Studio.
4. **Google OAuth (Optional):** Configure OAuth 2.0 Web Client callback `https://api.yourdomain.com/api/v1/auth/google/callback`.
5. **Sentry (Optional):** Provision Node and Next.js Sentry projects for `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN`.

---

## 2. Deploy Backend (`server/`) to Render or Railway
- **Build Command:** `npm install && npm run build --workspace=shared && npm run build --workspace=server`
- **Start Command:** `node server/dist/server.js` (or deploy with `server/Dockerfile`)
- **Health Check Path:** `/api/v1/health`
- **Required Production Environment Variables:**
  ```env
  NODE_ENV=production
  PORT=4000
  APP_NAME=BharatYatra
  CLIENT_ORIGIN=https://your-app.vercel.app
  API_PUBLIC_URL=https://api.yourdomain.com
  MONGODB_URI=mongodb+srv://...
  USE_IN_MEMORY_DB=false
  REDIS_URL=rediss://...
  JWT_ACCESS_SECRET=<64-char-random-hex>
  JWT_REFRESH_SECRET=<64-char-random-hex>
  COOKIE_SECURE=true
  AI_PROVIDER=gemini
  GEMINI_API_KEY=<your-gemini-key>
  GEMINI_MODEL=gemini-2.0-flash
  ROUTING_PROVIDER=osrm
  OSRM_BASE_URL=https://router.project-osrm.org
  OSM_USER_AGENT=BharatYatra/1.0 (ops@yourdomain.com)
  ```

After first database boot, run the initial geography, rate table, and place importers:
```bash
npm run seed:geo --workspace=server
npm run seed:rates --workspace=server
npm run import:nationwide --workspace=server
```

---

## 3. Deploy Frontend (`client/`) to Vercel
- **Root Directory:** `.` (monorepo root) or `client`
- **Build Command:** `npm run build --workspace=shared && npm run build --workspace=client`
- **Output Directory:** `.next`
- **Environment Variables:**
  ```env
  NEXT_PUBLIC_APP_NAME=BharatYatra
  NEXT_PUBLIC_SITE_URL=https://your-app.vercel.app
  NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api/v1
  INTERNAL_API_BASE_URL=https://api.yourdomain.com/api/v1
  NEXT_PUBLIC_MAPLIBRE_STYLE_URL=https://tiles.openfreemap.org/styles/liberty
  NEXT_PUBLIC_SENTRY_DSN=<optional>
  ```

---

## 4. Docker Compose (Self-Hosted / Staging)
```bash
docker compose up --build
```
Starts `mongo`, `redis`, `meilisearch`, `server` (`:4000`), and `client` (`:3000`).

---

## 5. Post-Deploy Verification Checklist
1. `curl https://api.yourdomain.com/api/v1/health` returns `status: "ok"` with `mongo: "connected"`.
2. Visit `https://your-app.vercel.app`, confirm the **Map of India** loads both **Street** and **Satellite** layers cleanly.
3. Verify `/sitemap.xml` and `/robots.txt` return valid responses.
4. Rotate or disable the seeded `admin@bharatyatra.example` password immediately in production.
