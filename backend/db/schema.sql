CREATE SCHEMA IF NOT EXISTS auditlens;

CREATE TABLE IF NOT EXISTS auditlens.sop_documents (
  sop_id UUID PRIMARY KEY,
  sop_name TEXT,
  file_type TEXT,
  file_data BYTEA,
  upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS auditlens.sop_rules (
  rule_id UUID PRIMARY KEY,
  sop_id UUID REFERENCES auditlens.sop_documents (sop_id),
  activity TEXT,
  frequency TEXT,
  threshold TEXT,
  responsible_role TEXT,
  severity TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS auditlens.log_files (
  log_id UUID PRIMARY KEY,
  file_name TEXT,
  file_type TEXT,
  upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
