from __future__ import annotations

from io import BytesIO
from typing import List

import pandas as pd


def parse_log_file(file_bytes: bytes, file_type: str) -> List[str]:
  """
  Parse a log file (CSV or Excel) into a list of human-readable text records.

  - file_type: 'csv' or 'xlsx' (or matching extension / content-type handled upstream)
  """
  normalized = file_type.lower().lstrip(".")

  if normalized not in {"csv", "xlsx"}:
    raise ValueError(f"Unsupported log file type: {file_type!r}. Expected csv or xlsx.")

  buffer = BytesIO(file_bytes)

  if normalized == "csv":
    df = pd.read_csv(buffer)
  else:  # xlsx
    df = pd.read_excel(buffer)

  # Ensure we have some columns to work with.
  if df.empty:
    return []

  records: List[str] = []

  # Try to use common column names if present; otherwise, fall back to a generic row representation.
  date_cols = [c for c in df.columns if str(c).lower() in {"date", "timestamp", "datetime"}]
  instrument_cols = [c for c in df.columns if "instrument" in str(c).lower() or "equipment" in str(c).lower()]
  activity_cols = [c for c in df.columns if "activity" in str(c).lower() or "action" in str(c).lower() or "event" in str(c).lower()]
  user_cols = [c for c in df.columns if "user" in str(c).lower() or "analyst" in str(c).lower() or "operator" in str(c).lower()]

  for _, row in df.iterrows():
    parts: list[str] = []

    # Date / timestamp
    if date_cols:
      date_val = row[date_cols[0]]
      if pd.notna(date_val):
        parts.append(str(date_val))

    # Activity / action
    if activity_cols:
      act_val = row[activity_cols[0]]
      if pd.notna(act_val):
        parts.append(str(act_val))

    # Instrument / equipment
    if instrument_cols:
      inst_val = row[instrument_cols[0]]
      if pd.notna(inst_val):
        parts.append(f"on {inst_val}")

    # User / analyst
    if user_cols:
      user_val = row[user_cols[0]]
      if pd.notna(user_val):
        parts.append(f"by {user_val}")

    if parts:
      records.append(" ".join(parts))
    else:
      # Fallback: simple stringified row.
      records.append(" ".join(str(v) for v in row.values if pd.notna(v)))

  return records

