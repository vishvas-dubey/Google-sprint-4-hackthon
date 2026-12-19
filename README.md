# DukaanSahayak AI 🇮🇳

**DukaanSahayak AI** is a multilingual AI platform for small Indian shopkeepers combining two specialized agents in **English, Hindi (हिंदी), and Marathi (मराठी)**:

1. **DukaanDost (Business Co-Pilot):** Inventory CRUD, deterministic low-stock alerts, supplier invoice upload & multimodal extraction, natural-language sales entry, purchase order drafts with human approval, and weekly sales trends.
2. **JanSahayak (Government Schemes Assistant):** 12 verified Indian Central & Maharashtra government schemes with official source URLs, document checklists, non-guaranteed eligibility checks, and government circular/notice document analysis.
3. **Unified AI Agent:** Single conversational interface powered by **Google Gemini (`@google/genai`) Function Calling** with validated server-side tools (`getInventory`, `recordSale`, `extractInvoice`, `updateInventory`, `getSalesSummary`, `generatePurchaseOrderDraft`, `searchSchemes`, `checkEligibility`, `getDocumentChecklist`).

---

## Live Free Deployment (CI/CD Ready)

This repository includes automated **GitHub Actions CI/CD** ([`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml)), a production multi-stage [`Dockerfile`](Dockerfile), and a 1-click free [`render.yaml`](render.yaml) blueprint so anyone can use the public URL for free!

### Option A: Permanent Free Public Hosting via Render (Recommended after Hackathon)
Because temporary hackathon GCP accounts expire the next day, Render's Free Docker tier keeps your app live permanently with automatic CI/CD on every `git push`:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Vikas-dubey-kumar/Google-sprint-4-hackthon)

1. Click **Deploy to Render** above (or go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint** and select `Vikas-dubey-kumar/Google-sprint-4-hackthon`).
2. Enter your `GEMINI_API_KEY` when prompted (get a free key anytime at [aistudio.google.com/api-keys](https://aistudio.google.com/api-keys)).
3. Click **Apply** — Render builds the `Dockerfile` and gives you a public `https://dukaansahayak-ai.onrender.com` URL that auto-redeploys on every push to `main`!

### Option B: Automated Google Cloud Run Deployment via GitHub Actions
Every push to `main` runs the CI pipeline and automatically deploys to **Google Cloud Run (`asia-south1`)** once you add these GitHub Repository Secrets (**Settings → Secrets and variables → Actions**):
- `GCP_PROJECT_ID`: Your Google Cloud project ID
- `GCP_SA_KEY`: Service Account JSON key (with Cloud Run Admin, Storage Admin, Service Account User)
- `GEMINI_API_KEY`: Your Gemini API key (kept strictly server-side)
- `FIREBASE_PROJECT_ID` *(optional)*: Your Firebase project ID for Cloud Firestore persistence

Or deploy directly from CLI:
```bash
gcloud run deploy dukaansahayak-ai --source . --region asia-south1 --allow-unauthenticated
```

---

## Local Development Setup

1. Clone the repo and create `.env`:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY=your_key_here` inside `.env` (never commit `.env`!).

2. Install dependencies & build:
   ```bash
   npm --prefix server install
   npm --prefix client install
   npm run build
   ```

3. Start the app:
   ```bash
   npm start
   ```
   Open `http://localhost:8080`.
