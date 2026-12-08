# HSG InternPilot — AI Internship Navigator

AI career copilot built for **University of St. Gallen (HSG)** students using **Next.js, Anthropic Claude / Gemini, and Vercel**.

## Key Features
- **Split-Screen Copilot Workspace** — warm editorial Notion/Arc-inspired UI with sticky sidebar controls and live 3-step Agent execution log.
- **CV Readiness Audit** — native PDF or pasted CV analysis with score gauge, strengths, priority fixes, and custom LinkedIn Internship deep-link (`f_E=1`).
- **Live Internship Discovery + Filter & Sort Bar** — combines Gemini Google Search grounding (optional), Arbeitnow live DACH/EU job API, and curated top Swiss/EU internships; filter by company/mode and sort by Match %, Est. Pay, or Company.
- **3-Tab Tailor & Prep Studio** per role:
  1. **CV Upgrades & DM:** Before → After quantified CV bullets, ATS keywords, <280-char LinkedIn DM, and short motivation note.
  2. **Live CV Preview (PDF):** Formatted Swiss 1-page CV sheet with toggleable AI highlights and 1-click **Print / Save as PDF**.
  3. **Voice Practice Interview:** Role-specific mock question with browser Web Speech API mic dictation + instant AI STAR grading (`POST /api/interview-eval`) and A+ spoken rewrite.
- **Saved Application Tracker** — persistent browser Kanban board (`Shortlisted → Applied → Interview`).

## API Routes
- `GET /api/health`
- `POST /api/navigate`
- `POST /api/tailor`
- `POST /api/interview-eval`
