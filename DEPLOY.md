# PlantBot AI - Single URL, Permanent Free Deploy

## One Link for Everything: `https://plantbot.onrender.com`

This deploys **ONE service** that serves both:
- Frontend (React) at `/`
- Backend API at `/api/`, `/auth/`, `/predict/`, etc.
- PostgreSQL Database (free)

---

## Deploy in 3 Steps (5 minutes)

### 1. Push to GitHub
```bash
cd /Users/user/Desktop/PlantBot-AI-main
git init
git add .
git commit -m "Single URL deploy"
# Create repo on GitHub first, then:
git remote add origin https://github.com/YOUR_USERNAME/PlantBot-AI-main.git
git branch -M main
git push -u origin main
```

### 2. Deploy on Render
1. Go to https://dashboard.render.com → **"New +"** → **"Blueprint"**
2. Connect your GitHub repo
3. Render reads `render.yaml` and creates:
   - **`plantbot`** (Web Service - Docker)
   - **`plantbot-db`** (PostgreSQL - Free)

### 3. Add Required Secrets (Render Dashboard → `plantbot` → Environment)
| Variable | Value | Required |
|----------|-------|----------|
| `GEMINI_API_KEY` | Your Google Gemini API key | **Yes** |
| `SMTP_HOST` | `smtp.gmail.com` | For email OTP |
| `SMTP_USER` | Your Gmail address | For email OTP |
| `SMTP_PASSWORD` | Gmail App Password | For email OTP |
| `TWILIO_ACCOUNT_SID` | (Optional) | For SMS |
| `TWILIO_AUTH_TOKEN` | (Optional) | For SMS |
| `TWILIO_PHONE_NUMBER` | (Optional) | For SMS |

**That's it.** No other config needed.

---

## Your Live Site
**Single URL: `https://plantbot.onrender.com`**

| Path | Serves |
|------|--------|
| `/` | Frontend (React App) |
| `/api/health` | Health Check |
| `/docs` | Swagger API Docs |
| `/auth/*` | Authentication API |
| `/predict/*` | Disease Detection API |
| `/diseases/*` | Disease Library API |
| `/dashboard/*` | Dashboard API |
| `/uploads/*` | Uploaded Images |

---

## Free Tier Limits (Render)
| Resource | Limit |
|----------|-------|
| Web Service | 512 MB RAM, 0.1 CPU |
| PostgreSQL | 1 GB storage, 90 days retention |
| Bandwidth | 100 GB/month |
| **Cost** | **$0/month forever** |

**Cold Start:** ~30-60 seconds after 15 min inactivity (free tier spins down)

---

## Fix Cold Start (Optional, Free)
Add a cron to ping `/health` every 10 minutes:
- **UptimeRobot** (free): Add monitor `https://plantbot.onrender.com/health` → 5 min interval
- **GitHub Actions**: See `.github/workflows/keep-alive.yml` below

---

## Custom Domain (Free)
1. Render Dashboard → `plantbot` → Settings → Custom Domains
2. Add `plantbot.yourdomain.com`
3. DNS: CNAME `plantbot` → `plantbot.onrender.com`
4. SSL auto-provisioned (Let's Encrypt)

---

## Files in This Repo
| File | Purpose |
|------|---------|
| `Dockerfile` | Multi-stage: builds frontend + backend |
| `render.yaml` | Blueprint: 1 service + 1 database |
| `backend/main.py` | FastAPI serves frontend from `./frontend/dist` |
| `frontend/vite.config.js` | Builds to `dist/` |

---

## No Other Work Needed
- ✅ Single URL for everything
- ✅ Permanent free tier
- ✅ Auto-deploy on git push
- ✅ Managed PostgreSQL
- ✅ SSL/HTTPS automatic
- ✅ Custom domain free