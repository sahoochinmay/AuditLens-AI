# AuditLens AI — Data Flow

This document describes how data moves through the system for each main use case: **SOP upload**, **log upload**, and **compliance analysis**.

---

## 1. SOP Upload Flow

User uploads an SOP file (PDF, DOCX, or TXT) from the frontend. The backend stores the file, extracts text, uses an LLM to extract rules, and persists rules in the database.

```
┌──────────┐     POST /sop/upload-sop      ┌──────────────┐     store file      ┌──────────────┐
│ Frontend │ ─────────────────────────────► │ sop_router   │ ──────────────────► │ PostgreSQL   │
│ (file)   │     multipart/form-data       │              │     INSERT          │ sop_documents│
└──────────┘                               └──────┬───────┘                     └──────────────┘
                                                  │
                                                  │ extract_text(file_bytes, file_type)
                                                  ▼
                                           ┌──────────────┐
                                           │ sop_parser   │  PDF/DOCX/TXT → plain text
                                           └──────┬───────┘
                                                  │
                                                  │ extract_rules_from_sop(sop_text)
                                                  ▼
                                           ┌──────────────┐     Groq API
                                           │rule_extractor│ ◄─────────────────  LLM returns
                                           └──────┬───────┘     JSON rules      JSON array of rules
                                                  │
                      (optional: normalize_rule    │
                       per rule for frequency_    │
                       days & threshold)          │
                                                  │ INSERT per rule
                                                  ▼
                                           ┌──────────────┐
                                           │ PostgreSQL   │
                                           │ sop_rules    │  activity, frequency, threshold,
                                           └──────────────┘  responsible_role, severity
```

**Steps in order:**

1. **Frontend** → User selects file; `uploadSOP(file)` sends `POST /sop/upload-sop` (multipart).
2. **sop_router** → Validates file type (pdf/docx/txt), generates `sop_id`, inserts row into `auditlens.sop_documents` (sop_id, sop_name, file_type, file_data).
3. **sop_parser** → `extract_text(file_bytes, file_type)` returns plain text from the document.
4. **rule_extractor** → `extract_rules_from_sop(sop_text)` calls Groq with a prompt; parses response into a list of rule dicts (activity, frequency, threshold, responsible_role, severity).
5. **sop_router** → For each rule, inserts a row into `auditlens.sop_rules` (rule_id, sop_id, activity, frequency, threshold, responsible_role, severity).
6. **Response** → Returns `{ sop_id, rules_extracted }` to the frontend.

**Data created:** One `sop_documents` row (file binary + metadata), N `sop_rules` rows linked by `sop_id`.

---

## 2. Log Upload Flow

User uploads a log file (CSV or XLSX). The backend stores only **metadata** in the database; file content is parsed to text lines and used to build a **FAISS vector index** persisted on disk.

```
┌──────────┐     POST /logs/upload-logs    ┌──────────────┐     metadata only   ┌──────────────┐
│ Frontend │ ─────────────────────────────► │ log_router   │ ──────────────────► │ PostgreSQL   │
│ (file)   │     multipart/form-data       │              │     INSERT          │ log_files    │
└──────────┘                               └──────┬───────┘                     └──────────────┘
                                                  │
                                                  │ parse_log_file(file_bytes, file_type)
                                                  ▼
                                           ┌──────────────┐
                                           │ log_parser   │  CSV/XLSX → list of text lines
                                           └──────┬───────┘  (e.g. "2024-01-15, Calibration, ...")
                                                  │
                                                  │ create_log_index(log_texts, log_id)
                                                  ▼
                                           ┌──────────────┐     persist to disk
                                           │vector_store  │ ────────────────────────────────►
                                           │              │  backend/vector_store/
                                           │ • embed      │  • log_{log_id}.index   (FAISS)
                                           │ • FAISS add  │  • log_{log_id}_texts.pkl
                                           └──────────────┘
```

**Steps in order:**

1. **Frontend** → User selects file; `uploadLogs(file)` sends `POST /logs/upload-logs` (multipart).
2. **log_router** → Validates file type (csv/xlsx), generates `log_id`, inserts row into `auditlens.log_files` (log_id, file_name, file_type).
3. **log_parser** → `parse_log_file(file_bytes, file_type)` returns a list of human-readable text lines (e.g. one per row, with date, activity, user, etc.).
4. **vector_store** → `create_log_index(log_texts, log_id)`:
   - Embeds all lines with sentence-transformers (`all-MiniLM-L6-v2`).
   - Builds a FAISS index and adds embeddings.
   - Saves index to `vector_store/log_{log_id}.index` and text list to `vector_store/log_{log_id}_texts.pkl`.
5. **Response** → Returns `{ log_id, entries_count }` (or similar) to the frontend.

**Data created:** One `log_files` row (metadata only); one FAISS index + one pickle file under `backend/vector_store/` keyed by `log_id`. Log file bytes are **not** stored in the DB.

---

## 3. Compliance Analysis Flow

User selects one SOP and one log on the Analyze page and runs “Analyze Compliance”. The backend loads rules for the SOP, retrieves log evidence per rule via semantic search, runs frequency/threshold/role checks, and returns per-rule status and evidence.

```
┌──────────┐     POST /compliance/analyze-compliance   ┌─────────────────────┐
│ Frontend │ ────────────────────────────────────────► │ compliance_router   │
│ sop_id   │     { sop_id, log_id }                    │ validate sop_id,    │
│ log_id   │                                           │ log_id exist in DB  │
└──────────┘                                           └──────────┬──────────┘
                                                                  │
                                                                  │ analyze_compliance(sop_id, log_id)
                                                                  ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│ compliance_engine                                                                                │
│                                                                                                  │
│  1. SELECT activity, frequency, threshold, responsible_role, severity                           │
│     FROM auditlens.sop_rules WHERE sop_id = %s                                                    │
│     ► Derive frequency_days from frequency column (numeric or text)                              │
│     ► Derive threshold value/constraint from threshold column                                    │
│                                                                                                  │
│  2. For EACH rule:                                                                               │
│     ┌─────────────────────────────────────────────────────────────────────────────────────────┐  │
│     │ search_logs(activity, k=10, log_id)                                                     │  │
│     │   ► vector_store loads log_{log_id}.index + log_{log_id}_texts.pkl                      │  │
│     │   ► Embed "activity" query → FAISS search → top-k log text snippets = evidence           │  │
│     └─────────────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                                  │
│  3. If no evidence → status = "no_evidence", violations = ["No log evidence..."]                 │
│                                                                                                  │
│  4. If evidence exists, run checks:                                                              │
│     • Frequency: extract dates from evidence; if any gap (days) > frequency_days → violation     │
│     • Threshold: extract numbers from evidence; if any value > max threshold → violation         │
│     • Role: extract "performed by" from evidence; if responsible_role set and no match → violation│
│                                                                                                  │
│  5. status = "potential_gap" if any violation, else "compliant"                                  │
│                                                                                                  │
│  6. Return list of { rule, evidence_found, status, violations }                                  │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
                                                                  │
                                                                  ▼
                                           ┌─────────────────────┐
                                           │ Response             │
                                           │ { analysis_results } │
                                           └──────────┬──────────┘
                                                      │
┌──────────┐     Inspections Readiness Score,        │
│ Frontend │ ◄── pie chart, table (rule, status,     │
│ Analyze  │     evidence, violations), PDF report    │
└──────────┘                                          │
```

**Steps in order:**

1. **Frontend** → User picks SOP and log; `analyzeCompliance(sop_id, log_id)` sends `POST /compliance/analyze-compliance` with `{ sop_id, log_id }`.
2. **compliance_router** → Verifies `sop_id` and `log_id` exist in the database; returns 404 if not.
3. **compliance_engine** → `analyze_compliance(sop_id, log_id)`:
   - Loads all rules for `sop_id` from `auditlens.sop_rules` (activity, frequency, threshold, responsible_role, severity).
   - For each rule, derives `frequency_days` and parsed threshold (supports both text and numeric strings in DB).
   - **Evidence retrieval**: `search_logs(activity, k=10, log_id=log_id)`:
     - Loads FAISS index and text list for `log_id` from `vector_store/`.
     - Embeds the activity string, runs FAISS search, returns top-10 log snippets as evidence.
   - **No evidence** → Append result with `status: "no_evidence"`, `violations: ["No log evidence found for this rule."]`.
   - **With evidence** → Run:
     - **Frequency check**: Extract dates from evidence; if `frequency_days` is set and any gap between consecutive dates > `frequency_days` → add frequency violation.
     - **Threshold check**: Extract numeric values from evidence; if threshold is set and any value exceeds the max (or is below the min) → add threshold violation.
     - **Role check**: Look for “performed by” / “by” / “operator” in evidence; if `responsible_role` is set and evidence does not reflect that role → add role violation.
   - Set **status**: `"potential_gap"` if there is at least one violation, otherwise `"compliant"`.
   - Append `{ rule, evidence_found, status, violations }` to results.
4. **compliance_router** → Returns `{ analysis_results }` to the frontend.
5. **Frontend** → Computes Inspection Readiness Score, renders pie chart (compliant / potential_gap / no_evidence), table with rule, status, evidence, violations, and optional “Download Audit Report” (e.g. jsPDF) including violations.

**Data read:** `sop_rules` for the chosen SOP; for the chosen log, only the persisted FAISS index and pickle in `vector_store/` (no DB read of log content). **No new data is written** during analysis.

---

## 4. Summary Table

| Flow              | Frontend action     | Backend entry      | DB writes        | External / disk                    |
|-------------------|--------------------|--------------------|------------------|------------------------------------|
| **SOP upload**    | Upload file        | POST /sop/upload-sop | sop_documents, sop_rules | Groq API (rule extraction)        |
| **Log upload**    | Upload file        | POST /logs/upload-logs | log_files (metadata) | vector_store/ (FAISS + pickle)   |
| **Compliance**    | Select SOP + log, Analyze | POST /compliance/analyze-compliance | None            | Read vector_store/ for log_id      |

These flows show how data enters the system (SOP and log uploads), where it is stored (DB vs vector_store), and how analysis uses rules and semantic search to produce per-rule status and evidence without modifying stored data.
