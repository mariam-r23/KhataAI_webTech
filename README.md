# KhataAI — digital khata for shopkeepers (Web Technologies semester project)

A shopkeeper photographs a handwritten ledger page, or just speaks ("Aslam ko paanch sau ka udhaar diya"),
and KhataAI turns it into structured entries, tracks every customer's udhaar, drafts WhatsApp reminders,
flags low stock and scores how reliably each customer pays back.

Originally a hackathon prototype (React + FastAPI); re-built here on the course stack. The original planning
docs are kept in `docs/original-hackathon/`.

## Stack (mapped to the course labs)

| Layer | Technology | Lab |
|---|---|---|
| Page structure, forms, tables, semantic tags, accessibility (`label`, `alt`, `aria-*`) | HTML5 via JSX | Lab 01 |
| Design system, Flexbox/Grid, media queries, custom overrides loaded **after** Bootstrap | `client/src/styles/app.css` | Lab 02 |
| Grid, navbar, cards, forms, modal, buttons, utilities | Bootstrap 5 | Lab 03 |
| `fetch`, async/await, DOM events, `localStorage` (JWT), JSON, validation, `setTimeout` (debounce) | JavaScript | Lab 04 |
| Components, props, state, effects, controlled forms, lifting state, routing, context, custom hooks | React 19 + Vite + React Router | Labs 6-8 |
| REST API, middleware, routing | Node.js + Express 5 | — |
| Database | MongoDB (official driver; Atlas in production) | — |
| Auth & security | bcrypt, JWT, Helmet, rate limiting, Zod validation | — |
| AI module | Alibaba Qwen (primary) with Google Gemini fallback: vision OCR, text parsing, speech-to-text; Qwen text-to-speech with browser voice fallback | — |

## Run it

Needs Node 20.19+ (22 recommended).

```bash
# terminal 1 — API on :4000
cd server
cp .env.example .env        # AI_MOCK=true works with no keys
npm install
# set MONGODB_URI in server/.env first (MongoDB Atlas free cluster)
npm run seed                # demo data: demo@khata.ai / demo1234
npm run dev

# terminal 2 — React app on :5173 (proxies /api to :4000)
cd client
npm install
npm run dev
```

Open http://localhost:5173 and use **Fill in the demo account**.

Real AI: put `DASHSCOPE_API_KEY` + `DASHSCOPE_BASE_URL` (Qwen) and/or `GEMINI_API_KEY` (Gemini) in `server/.env` and set `AI_MOCK=false`.
Providers are tried in that order (Qwen, then Gemini); one that fails with an auth/quota error is skipped for a few minutes. If both fail, sample data marked "mock" is shown (set `AI_MOCK_FALLBACK=false` to show an error instead). `GET /api/ai/status` lists the active providers.
The key lives only on the server; the browser never sees it.

Tests: `cd server && npm test` (14 tests, local MongoDB replica set, AI mocked).

Deployed on Vercel (`vercel.json`, `api/index.js`; set `MONGODB_URI`, `JWT_SECRET`, `AI_MOCK`). Single-server alternative: `cd client && npm run build`, then `cd server && npm start`; Express serves `client/dist`.

## Features

- Register / login (JWT), every query scoped to the logged-in shop
- Add entries by **photo** (OCR → review → save), **voice** (record → transcript → read-back → confirm) or typing
- Customers with live balances, per-customer history, edit / delete, search
- Dashboard: outstanding udhaar, today's totals, 7-day chart (hand-made SVG), spoken daily summary (TTS with browser fallback)
- Udhaar reminders in Roman Urdu / English / Urdu with one-tap WhatsApp
- Voice stock nudges ("chini khatam ho gayi") + manual stock list
- Trust score per customer and overall (explainable 3-factor heuristic)
- Per-customer **udhaar limit** with usage meter and a soft warning (never blocks)
- **Udhaar ageing** on the dashboard (0-7, 8-30, 31-60, 60+ days since last payment)
- **Export** the whole ledger as spreadsheet-safe CSV
- Spoken summaries in English, Roman Urdu and Urdu script with Listen / Pause / Resume / Stop; Roman Urdu numbers are spoken as words
- Installable on a phone (web manifest + icons); self-hosted fonts (Fraunces, Inter, Noto Nastaliq Urdu)
- Responsive: sidebar on desktop, bottom nav on phones

## Project layout

```
server/src
  app.js, index.js, config.js
  db/            index.js (schema), seed.js
  middleware/    auth, validate (Zod), upload (multer), errorHandler
  routes/        auth, customers, transactions, insights, ai
  services/      ledger, dashboard, trustScore, reminders, stock, summary, ai/{ocr,parser,ruleParser,stt,tts,client}
  tests/api.test.js
client/src
  api/client.js          fetch wrapper (adds JWT)
  context/               AuthContext, ToastContext
  hooks/                 useFetch, useRecorder
  components/            Layout, ui, Icon, Money, TrendChart, ScoreRing, EntryRow
  pages/                 Auth, Dashboard, Customers, CustomerDetail, AddEntry, Reminders, Stock, Trust
  styles/app.css
```

## API (all `/api`, JWT in `Authorization: Bearer …` except auth)

| Method & path | Purpose |
|---|---|
| POST `/auth/register`, `/auth/login`; GET `/auth/me` | Accounts |
| GET/POST `/customers`; GET/PATCH/DELETE `/customers/:id` | Customers (detail includes history + trust) |
| GET/POST `/transactions`; POST `/transactions/bulk`; DELETE `/transactions/:id` | Ledger entries (balances recomputed) |
| GET `/dashboard`, `/score`, `/summary/today` | Insights (dashboard includes udhaar ageing; summary has English, Roman Urdu and Urdu text) |
| GET `/export/ledger.csv` | Download the ledger as CSV |
| GET `/reminders?lang=`; POST `/reminders/:id/log` | Udhaar reminders |
| GET/POST `/stock`; PATCH/DELETE `/stock/:id` | Stock flags |
| GET `/ai/status`; POST `/ai/photo`, `/ai/voice`, `/ai/speak` | AI module (proposals are **never** auto-saved) |

## Deliverables (`docs/deliverables/`)

- `KhataAI_Project_Report.docx` - full report (diagrams, screenshots, tests, contributions - fill in the placeholders)
- `KhataAI_Presentation.pptx` - 12-slide deck with speaker notes
- `KhataAI_Pitch_and_Market_Brief.docx` - market stats with sources, pitch, honest evaluation, demo script
- `KhataAI_Viva_Prep.docx` - Q&A bank, request trace, code map, 15 on-spot change drills
- `screenshots/` and `diagrams/` - images used above

## Database

See `docs/DATABASE.md` (ER diagram + design notes).

## Marking scheme → where to look (150 marks)

| Component | Evidence in this repo |
|---|---|
| Functionality & modules | Features above, all working end to end |
| UI/UX & responsiveness | `client/src/styles/app.css`, `components/Layout.jsx`, mobile bottom nav, empty/loading/error states |
| AI module | `server/src/services/ai/*`, `client/src/pages/AddEntryPage.jsx` (review-before-save design) |
| Technical quality | FK constraints + CHECKs, Zod validation, JWT + bcrypt, Helmet, rate limits, tests |
| Report | `docs/deliverables/KhataAI_Project_Report.docx` |
