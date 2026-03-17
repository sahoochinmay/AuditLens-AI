# AuditLens AI

AI-powered SOP compliance and inspection readiness platform. It ingests **Standard Operating Procedures (SOPs)** and **operational logs**, then checks whether log activity aligns with SOP rules and highlights compliance gaps for audit readiness.

---

## Documentation

- **[Architecture](docs/ARCHITECTURE.md)** — Layers, backend structure (routers, services, DB), frontend, compliance engine logic, and configuration.
- **[Data flow](docs/DATA_FLOW.md)** — Step-by-step flows for SOP upload, log upload, and compliance analysis (with ASCII diagrams).

---

## Architecture (overview)

| Layer       | Tech                         | Role                                                                 |
|------------|------------------------------|----------------------------------------------------------------------|
| **Frontend** | React 19, Vite, Tailwind     | SPA at `http://localhost:5173`; calls backend API                    |
| **Backend**  | FastAPI                      | REST API at `http://localhost:8000`; CORS allowed for port 5173    |
| **Database** | PostgreSQL (e.g. Render)    | Schema `auditlens`: SOPs, rules, log metadata                       |
| **AI / ML**  | Groq, sentence-transformers, FAISS | Rule extraction from SOPs; semantic search over log entries   |

---

## Backend (FastAPI)

### Entry

- **`main.py`** – App title: "AuditLens AI API". Mounts `sop_router`, `log_router`, `compliance_router`. CORS for `localhost:5173` / `127.0.0.1:5173`. Health: `GET /health`.

### Database (`db/`)

- **`schema.sql`** – Defines:
  - **`auditlens.sop_documents`** – SOP file binary + metadata (name, type, upload date).
  - **`auditlens.sop_rules`** – Extracted rules per SOP (activity, frequency, threshold, responsible_role, severity).
  - **`auditlens.log_files`** – Log file metadata only (no file content in DB).
- **`database.py`** – `connection()` context manager; uses `DATABASE_URL` from env.
- **`init_db.py`** – Runs schema SQL to create tables.

### Routers

- **SOP** (`/sop`):
  - `POST /sop/upload-sop` – Upload PDF/DOCX/TXT → store in DB → extract text → **Groq** extracts rules → store in `sop_rules`.
  - `GET /sop/sops` – List SOPs (id, name, type, upload_date).
- **Logs** (`/logs`):
  - `POST /logs/upload-logs` – Upload CSV/XLSX → store metadata in DB → parse to text rows → **FAISS vector index** per `log_id` (saved under `backend/vector_store/`).
  - `GET /logs` – List log files (id, name, upload_date).
- **Compliance** (`/compliance`):
  - `POST /compliance/analyze-compliance` – Body `{ sop_id, log_id }` → loads SOP rules, runs **semantic search** in that log’s index for each rule’s "activity" → returns per-rule status and evidence.

### Services

- **`sop_parser`** – PDF (pypdf), DOCX (python-docx), TXT → plain text.
- **`rule_extractor`** – Sends SOP text to **Groq** (e.g. `llama-3.1-8b-instant`), parses JSON array of rules (activity, frequency, threshold, responsible_role, severity).
- **`log_parser`** – CSV/XLSX → pandas → list of human-readable text lines (date, activity, instrument, user, etc.).
- **`vector_store`** – **sentence-transformers** (`all-MiniLM-L6-v2`) + **FAISS**; `create_log_index(log_texts, log_id)` persists index + pickle of texts; `search_logs(query, k, log_id)` does semantic search.
- **`compliance_engine`** – For each SOP rule, uses rule "activity" as query → `search_logs(..., log_id)` → evidence count → status: `compliant` (≥2), `potential_gap` (1), `no_evidence` (0).

---

## Frontend (React + Vite)

- **Routes**: `/` (Landing), `/dashboard`, `/sops`, `/logs`, `/analyze`.
- **`api.js`** – Axios baseURL `http://localhost:8000`; `uploadSOP`, `uploadLogs`, `getSOPs`, `getLogs`, `analyzeCompliance`.
- **Pages**:
  - **SOPs** – Upload PDF/DOCX/TXT; list uploaded SOPs.
  - **Logs** – Upload CSV/XLSX; list uploaded logs.
  - **Analyze** – Pick one SOP + one log → "Analyze Compliance" → **Inspection Readiness Score**, pie chart (Compliant / Potential gap / No evidence), table of rules with status, evidence, and CAPA-style text; **Download Audit Report** (jsPDF).
- **UI** – `DashboardLayout` + `Sidebar` ("AuditLens AI", nav: Dashboard, SOP Documents, Log Files, Analyze); Tailwind; Recharts for pie chart.

---

## Data and config

- **Env** – Backend expects `DATABASE_URL`; rule extraction uses `GROQ_API_KEY` (optional: `GROQ_MODEL`, `GROQ_MAX_SOP_CHARS`).
- **Log content** – Not stored in DB; only in `vector_store/` (FAISS index + pickle per `log_id`).
- **SOP content** – Stored as binary in `sop_documents`; rules in `sop_rules`.

---

## End-to-end flow

1. User uploads **SOP** → backend stores file, extracts text, calls Groq to get rules → saves rules linked to `sop_id`.
2. User uploads **log** (CSV/XLSX) → backend stores metadata, parses to text lines, builds FAISS index for that `log_id` and saves it under `vector_store/`.
3. User goes to **Analyze**, selects SOP + log, runs analysis → backend loads rules for `sop_id`, for each rule searches that log’s FAISS index by "activity" text → returns status + evidence; frontend shows score, chart, table, and PDF report.

---

## Setup and run

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # On Windows
pip install -r requirements.txt
```

Create a `.env` in `backend/` with at least:

- `DATABASE_URL` – PostgreSQL connection string
- `GROQ_API_KEY` – For SOP rule extraction

Initialize the database:

```bash
python -m db.init_db
```

Run the API:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- API root: `http://localhost:8000/`
- Health: `http://localhost:8000/health`
- Swagger UI: `http://localhost:8000/docs`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App: `http://localhost:5173`

---

## Project structure

```
ctrlAltDelete/
├── backend/
│   ├── main.py              # FastAPI app
│   ├── db/
│   │   ├── schema.sql
│   │   ├── database.py
│   │   └── init_db.py
│   ├── routers/
│   │   ├── sop_router.py
│   │   ├── log_router.py
│   │   └── compliance_router.py
│   ├── services/
│   │   ├── sop_parser.py
│   │   ├── rule_extractor.py
│   │   ├── log_parser.py
│   │   ├── vector_store.py
│   │   └── compliance_engine.py
│   └── vector_store/        # FAISS indexes + pickles (per log_id)
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── services/api.js
│       ├── pages/           # Landing, Dashboard, SOPs, Logs, Analyze
│       └── components/      # DashboardLayout, Sidebar
└── README.md
```
