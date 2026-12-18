# PlantBot AI - Render Deployment Guide

## Prerequisites
- GitHub account
- Render account (free at render.com)

## Step 1: Push to GitHub
```bash
cd /Users/user/Desktop/PlantBot-AI-main
git init
git add .
git commit -m "Initial commit for Render deployment"
# Create repo on GitHub first, then:
git remote add origin https://github.com/YOUR_USERNAME/PlantBot-AI-main.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy on Render
1. Go to https://dashboard.render.com
2. Click **"New +"** → **"Blueprint"**
3. Connect your GitHub repo
4. Render will detect `render.yaml` and create:
   - **plantbot-api** (Web Service)
   - **plantbot-frontend** (Static Site)
   - **plantbot-db** (PostgreSQL Database)

## Step 3: Configure Environment Variables
After deployment, go to each service and add these **required** variables:

### Backend (plantbot-api) - Required:
| Variable | Value |
|----------|-------|
| `GEMINI_API_KEY` | Your Google Gemini API key |
| `SMTP_HOST` | Your SMTP server (e.g., smtp.gmail.com) |
| `SMTP_USER` | Your email |
| `SMTP_PASSWORD` | Your app password |
| `OLLAMA_BASE_URL` | Leave empty or use external Ollama |
| `OLLAMA_MODEL` | gemma3:1b |

### Backend (plantbot-api) - Optional (for SMS):
| Variable | Value |
|----------|-------|
| `TWILIO_ACCOUNT_SID` | Your Twilio SID |
| `TWILIO_AUTH_TOKEN` | Your Twilio token |
| `TWILIO_PHONE_NUMBER` | Your Twilio phone number |

### Frontend (plantbot-frontend):
No additional variables needed (VITE_API_URL is set in render.yaml)

## Step 4: Access Your Live Site
- **Frontend:** `https://plantbot.onrender.com`
- **Backend API:** `https://plantbot-api.onrender.com`
- **API Docs:** `https://plantbot-api.onrender.com/docs`

## Notes
- First deploy takes 5-10 minutes (model download + build)
- Free tier spins down after 15 min inactivity (cold start ~30s)
- SQLite → PostgreSQL migration happens automatically
- Model file (9.7MB) is included in repo
- Ollama/Gemma 3 vision requires external service (not on Render free tier)

## Image storage & persistence (important)
Uploaded leaf images are written to `/app/uploads` and served at `/uploads`.
Render's container filesystem is **ephemeral**: without a persistent disk, uploaded
images are deleted on every redeploy/restart, so old historical reports would
lose their thumbnails/originals.

`render.yaml` now attaches a persistent disk (`plantbot-uploads`) mounted at
`/app/uploads` and sets `UPLOADS_DIR=/app/uploads`, so images survive redeploys.

> Render persistent disks require a **paid** (non-free) instance. If you must stay
> on the free tier, the container filesystem is still ephemeral and images should
> be moved to external object storage (e.g. S3/R2) with a database key — that is
> a larger change. At minimum, be aware old scan images may not persist on free tier.

The database (Postgres via `DATABASE_URL`) is persistent regardless; only the
image files depend on the disk above.