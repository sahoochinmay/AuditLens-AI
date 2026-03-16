from __future__ import annotations

from typing import Any, Dict, List

from db.database import connection
from services.vector_store import search_logs


def analyze_compliance(sop_id: str, log_id: str) -> List[Dict[str, Any]]:
  """
  Analyze compliance for all rules associated with a given SOP against a specific log file.

  - Fetches rules from auditlens.sop_rules for sop_id.
  - Uses the FAISS index for log_id (via load_log_index / search_logs) to find evidence.
  - For each rule activity, calls search_logs(query, log_id) to get relevant log entries.
  """
  with connection() as conn:
    with conn:
      with conn.cursor() as cur:
        cur.execute(
          """
          SELECT activity, frequency, threshold, responsible_role, severity
          FROM auditlens.sop_rules
          WHERE sop_id = %s
          """,
          (sop_id,),
        )
        rows = cur.fetchall()

  results: List[Dict[str, Any]] = []

  for activity, frequency, threshold, responsible_role, severity in rows:
    # Build a human-readable rule description, prioritizing the activity text.
    rule_parts = []
    if activity:
      rule_parts.append(str(activity))
    if frequency:
      rule_parts.append(f"(frequency: {frequency})")
    if threshold:
      rule_parts.append(f"(threshold: {threshold})")

    rule_text = " ".join(rule_parts) if rule_parts else str(activity or "").strip()

    # Use the activity text as the semantic search query; search_logs loads the index for log_id.
    query = str(activity or "").strip()
    if not query:
      evidence: List[str] = []
    else:
      try:
        matches = search_logs(query, k=5, log_id=log_id)
      except Exception:
        # If the vector index is not available or search fails, treat as no evidence.
        matches = []
      evidence = [text for text, _dist in matches]

    # Simple status heuristic based on evidence count.
    if not evidence:
      status = "no_evidence"
    elif len(evidence) == 1:
      status = "potential_gap"
    else:
      status = "compliant"

    results.append(
      {
        "rule": rule_text,
        "evidence_found": evidence,
        "status": status,
      }
    )

  return results

