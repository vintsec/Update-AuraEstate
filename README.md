# PropAssist

**PropAssist** (formerly AuraEstate; Worker slug: `update-auraestate`) — Enterprise-grade luxury real-estate advisory and builder knowledge platform connecting prospective buyers with verified project dossiers and developers with real-time dossier curation, PDF brochure text extraction, and sales lead tracking.

- **Live Demo:** `https://propassist.tech`
- **Repository:** `https://github.com/vintsec/Update-AuraEstate`

---

## Implemented Features

- **PropAssist Concierge (Buyer Chat):** Grounded AI assistant answering buyer inquiries about configurations, carpet areas, amenities, and pricing from active dossiers, with markdown tables, bold figures, copy actions, and Sales Callback modal triggers.
- **Builder Admin Console:** Create/edit knowledge sources, upload and index PDF brochures with client-side extraction (`pdfjs-dist`), toggle active/inactive states, and manage lead stages (`new`, `contacted`, `scheduled`, `closed`).
- **Platform Guide & Architecture ("How It Works" Tab):** Architectural overview and step-by-step usage walkthrough.
- **Sales Lead Tracking & Callback Modal:** Consultation and site-visit inquiry intake with pipeline management.
- **Real-Time Data Synchronization:** Firestore `onSnapshot` listeners across `knowledge_sources`, `knowledge_blobs`, and `sales_inquiries`.

---

## Tech Stack

- **Frontend & UI:** React (`^19.0.1`), React DOM (`^19.0.1`), Tailwind CSS (`^4.3.3`), Vite (`^8.3.0`), Lucide React (`^0.546.0`), Motion (`^12.23.24`), `react-markdown` (`^10.1.0`), `remark-gfm` (`^4.0.1`), TypeScript (`^7.0.2`).
- **AI & Document Parsing:** `@google/genai` (`^2.4.0`), `pdfjs-dist` (`^6.5.438`).
- **Backend & Database:** Express (`^4.21.2`), Firebase (`^13.4.0`), `tsx` (`^4.21.0`).

---

## Architecture & Folder Structure

- **Frontend SPA (`src/`):**
  - `src/App.tsx`: Root application shell, navigation tabs, and Firestore data subscriptions.
  - `src/components/BuyerChat.tsx`: Buyer chat interface, markdown formatting, and starter prompts.
  - `src/components/BuilderAdmin.tsx`: Builder dashboard for knowledge curation and lead management.
  - `src/components/HowItWorks.tsx`: Platform guide and architectural walkthrough tab.
  - `src/components/SalesContactModal.tsx`: Sales callback and site-visit inquiry modal.
  - `src/services/firestoreService.ts`: Firestore database operations and security invariant helpers.
  - `src/utils/pdfExtractor.ts`: Client-side PDF text extraction utility using `pdfjs-dist`.
- **Backend & Worker Entrypoints:**
  - `server.ts`: Express development server with Vite middleware and `/api/chat` fallback routes.
  - `worker/index.ts`: Cloudflare Worker ES module handling AI Gateway requests, SSE stream parsing, and Workers AI fallback.
- **Cloudflare Bindings:**
  - `ASSETS`: Directory `./dist`, with `run_worker_first: ["/api/*"]`.
  - `AI`: Workers AI binding.
- **API Routes:** `/api/chat`, `/api/health`.

---

## AI & Gateway Setup

- **SDK & Workers AI:** `@google/genai` SDK and Cloudflare Workers AI (`env.AI`).
- **Cloudflare AI Gateway:** `https://gateway.ai.cloudflare.com/v1/{account_id}/{gateway_id}/compat/chat/completions` supporting OpenAI-compatible custom routes and multi-provider fallback.
- **Fallback Behavior:** Automatic fallback to Workers AI via the `AI` binding when gateway or primary API keys hit rate limits or unavailability.

---

## Configuration & Required Runtime Secrets

- **Non-Secret Config / Bindings (`wrangler.jsonc`):**
  - `name`: `update-auraestate`
  - `main`: `worker/index.ts`
  - `compatibility_date`: `2026-12-05`
  - `keep_vars`: `true`
  - `vars`: `CF_ACCOUNT_ID`, `CF_GATEWAY_ID`
  - `observability`: `true`
  - `ai`: `AI`
  - `assets`: `ASSETS`
- **Required Runtime Secrets / Environment Variables:**
  - `GEMINI_API_KEY`
  - `CF_ACCOUNT_ID`
  - `CF_GATEWAY_ID`
  - `CF_API_TOKEN`
- **Optional Provider Keys / Models:**
  - `OPENAI_API_KEY`, `OPENAI_MODEL`
  - `NVIDIA_API_KEY`, `NVIDIA_MODEL`
  - `GROQ_API_KEY`, `GROQ_MODEL`
  - `MISTRAL_API_KEY`, `MISTRAL_MODEL`
  - `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`
  - `CF_MODEL`

---

## Available Scripts (`package.json`)

- `npm run dev` (`tsx server.ts`)
- `npm run start` (`node server.ts`)
- `npm run build` (`vite build`)
- `npm run preview` (`vite preview`)
- `npm run clean` (`rm -rf dist server.js`)
- `npm run lint` (`tsc --noEmit`)
