# AuditLens AI — Architecture

This document describes the high-level architecture of the AuditLens AI platform: layers, components, and how they interact.

---

## 1. Purpose

AuditLens AI is an **SOP compliance and inspection readiness** platform. It:

- Ingests **Standard Operating Procedures (SOPs)** and **operational logs**
- Extracts **rules** from SOPs (activity, frequency, threshold, responsible role)
- Matches rules against log evidence via **semantic search**
- Detects **violations** (frequency gaps, threshold exceedances, role mismatches)
- Surfaces **compliance status** per rule and supports **audit reporting**

---

## 2. High-Level Layers

```
┌─────────────────────────────────────────────────────────────────────────┐
│  FRONTEND (React 19, Vite, Tailwind)                                     │
│  http://localhost:5173                                                   │
│  • Landing, Dashboard, SOPs, Logs, Analyze                              │
│  • API client → Backend REST                                             │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  BACKEND (FastAPI)                                                       │
│  http://localhost:8000                                                   │
│  • Routers: /sop, /logs, /compliance                                     │
│  • Services: parsing, rule extraction, vector store, compliance engine   │
└─────────────────────────────────────────────────────────────────────────┘
                    │                           │
                    ▼                           ▼
┌──────────────────────────────┐   ┌──────────────────────────────────────┐
│  PostgreSQL (auditlens)      │   │  AI / ML                              │
│  • sop_documents, sop_rules  │   │  • Groq (rule extraction)             │
│  • log_files (metadata only) │   │  • sentence-transformers + FAISS     │
└──────────────────────────────┘   │    (vector index per log)            │
                                    └──────────────────────────────────────┘
```

| Layer      | Technology                         | Role |
|-----------|-------------------------------------|------|
| **Frontend** | React 19, Vite, Tailwind           | SPA; uploads SOPs/logs, runs analysis, shows results and PDF report |
| **Backend**  | FastAPI                            | REST API; CORS for frontend; mounts SOP, logs, compliance routers |
| **Database** | PostgreSQL                         | Persists SOPs (file + metadata), rules, log metadata; schema `auditlens` |
| **AI / ML**  | Groq, sentence-transformers, FAISS | LLM extracts rules from SOP text; embeddings + vector search over logs |

---

## 3. Backend Structure

### 3.1 Entry Point

- **`main.py`** — FastAPI app: title "AuditLens AI API", CORS for `localhost:5173` / `127.0.0.1:5173`, health `GET /health`, mounts three routers.

### 3.2 Database (`backend/db/`)

- **`schema.sql`** — Defines:
  - **`auditlens.sop_documents`** — SOP file binary (`file_data`), `sop_name`, `file_type`, `upload_date`.
  - **`auditlens.sop_rules`** — One row per extracted rule: `rule_id`, `sop_id`, `activity`, `frequency`, `threshold`, `responsible_role`, `severity`, `created_at`.
  - **`auditlens.log_files`** — Log metadata only: `log_id`, `file_name`, `file_type`, `upload_date` (log content is not stored in DB).
- **`database.py`** — `connection()` context manager using `DATABASE_URL` from environment.
- **`init_db.py`** — Applies schema to create tables.

### 3.3 Routers

| Router        | Prefix        | Endpoints |
|---------------|---------------|-----------|
| **SOP**       | `/sop`        | `POST /upload-sop` — upload PDF/DOCX/TXT, store file, extract text → Groq extracts rules → insert into `sop_rules`. `GET /sops` — list SOPs with rules count. `GET /sops/{sop_id}` — single SOP with full rules list. |
| **Logs**      | `/logs`       | `POST /upload-logs` — upload CSV/XLSX, store metadata in DB, parse to text lines, build FAISS index for `log_id`, persist under `vector_store/`. `GET /logs` — list log files. `GET /logs/{log_id}` — log metadata + parsed entries. |
| **Compliance**| `/compliance` | `POST /analyze-compliance` — body `{ sop_id, log_id }`; validates IDs; runs `analyze_compliance(sop_id, log_id)`; returns `{ analysis_results }`. |

### 3.4 Services

| Service               | Role |
|------------------------|------|
| **`sop_parser`**       | Extracts plain text from PDF (pypdf), DOCX (python-docx), or TXT. |
| **`rule_extractor`**   | Sends SOP text to **Groq** (e.g. llama-3.1-8b-instant); returns JSON array of rules (activity, frequency, threshold, responsible_role, severity). |
| **`rule_normalizer`**  | Optional: `normalize_rule(rule)` converts textual frequency/threshold into numeric `frequency_days` and numeric `threshold` for consistent storage and analysis. |
| **`log_parser`**       | CSV/XLSX → pandas → list of human-readable text lines (e.g. date, activity, instrument, user). |
| **`vector_store`**    | **sentence-transformers** (`all-MiniLM-L6-v2`) for embeddings; **FAISS** for similarity search. `create_log_index(log_texts, log_id)` builds and persists index + text list per `log_id`. `search_logs(query, k, log_id)` returns top-k similar log snippets. |
| **`compliance_engine`**| For each SOP rule: loads activity, frequency, threshold, responsible_role; derives `frequency_days` and threshold value from DB columns; retrieves evidence via `search_logs(activity, ...)`; runs **frequency**, **threshold**, and **role** checks; sets status `no_evidence` / `potential_gap` / `compliant` and returns evidence + violations. |

---

## 4. Frontend Structure

- **Routes**: `/` (Landing), `/dashboard`, `/sops`, `/logs`, `/analyze`.
- **`api.js`** — Axios client to `http://localhost:8000`: `uploadSOP`, `uploadLogs`, `getSOPs`, `getSOPWithRules`, `getLogs`, `getLogWithEntries`, `analyzeCompliance`.
- **Pages**: SOPs (upload + list), Logs (upload + list), Analyze (select SOP + log → run analysis → Inspection Readiness Score, pie chart, rules table with status/evidence/violations, Download Audit Report PDF).
- **UI**: `DashboardLayout`, `Sidebar`, Tailwind, Recharts for pie chart, jsPDF for report.

---

## 5. Data Storage Summary

| Data              | Stored in DB?        | Elsewhere                    |
|-------------------|----------------------|------------------------------|
| SOP file bytes    | Yes (`sop_documents`) | —                            |
| SOP rules         | Yes (`sop_rules`)    | —                            |
| Log file bytes    | No                   | Not persisted                |
| Log parsed lines  | No                   | `vector_store/` (pickle + FAISS index per `log_id`) |
| Log metadata      | Yes (`log_files`)    | —                            |

---

## 6. Configuration

- **Backend env**: `DATABASE_URL` (required), `GROQ_API_KEY` (for rule extraction), optional `GROQ_MODEL`, `GROQ_MAX_SOP_CHARS`.
- **Frontend**: API base URL `http://localhost:8000` (configurable in `api.js`).

---

## 7. Compliance Engine (Logic Summary)

- **Input**: `sop_id`, `log_id`.
- **Per rule**: Read activity, frequency, threshold, responsible_role from `sop_rules`; derive `frequency_days` and numeric threshold (supports both raw text and normalized numeric strings).
- **Evidence**: `search_logs(activity, k=10, log_id=log_id)` over that log’s FAISS index.
- **Status**:
  - **no_evidence** — No log evidence for the rule.
  - **potential_gap** — Evidence exists but at least one violation (frequency gap, threshold exceeded, or role mismatch).
  - **compliant** — Evidence exists and no violations.
- **Output**: List of `{ rule, evidence_found, status, violations }`.

This architecture keeps a clear separation: frontend for UX, backend for API and business logic, database for durable state, and vector store for semantic search over log content.
