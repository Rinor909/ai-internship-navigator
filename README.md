# AI Internship Navigator

AI career agent built with **Next.js + Anthropic Claude / Gemini + Vercel** that analyzes a student's CV, sources matching internships with direct LinkedIn Internship deep-links (`f_E=1`), and tailors CV bullets + outreach messages per role.

## Team Split

- **Person A (Backend & AI Agent):** `src/lib/*`, `src/app/api/*`, Vercel env config
- **Person B (Frontend UI):** `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/components/*`

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add your key(s):
   ```bash
   cp .env.example .env.local
   ```
   - `ANTHROPIC_API_KEY` (primary AI engine)
   - `GEMINI_API_KEY` (optional: enables live Google Search grounding for real-time internship discovery + fallback LLM)
3. Run locally:
   ```bash
   npm run dev
   ```

## API Contracts (for Person B)

All response TypeScript types are exported from `src/lib/types.ts`.

### `GET /api/health`
Returns `{ status: "ok", providers: { anthropic: boolean, gemini: boolean } }`.

### `POST /api/navigate`
**Request JSON:**
```json
{
  "goal": "Summer 2026 Consulting or Product internship",
  "location": "Zurich, Switzerland",
  "workMode": "Hybrid",
  "cvText": "Student CV text...",
  "cvPdfBase64": "optional base64-encoded PDF (without data: prefix)"
}
```
**Response:** `NavigateResponse` (contains `provider`, `sourcesUsed`, `agentSteps`, `cvProfile`, and 6 ranked `internships` each with `matchScore`, `whyYouFit`, `skillGaps`, `linkedinUrl`, `applyUrl`).

### `POST /api/tailor`
**Request JSON:**
```json
{
  "cvText": "Student CV text...",
  "cvPdfBase64": "optional base64-encoded PDF",
  "internship": { "...RankedInternship object from /api/navigate..." }
}
```
**Response:** `TailorResponse` (`tailoredSummary`, `bulletRewrites[]`, `keywordsToAdd[]`, `coldOutreachMessage`, `coverNote`, `interviewQuestion`).
