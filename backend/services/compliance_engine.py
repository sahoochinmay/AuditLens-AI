"""
Compliance analysis engine: matches SOP rules to log evidence and detects violations.

- No evidence → no_evidence
- Evidence present but frequency / threshold / role violation → potential_gap
- Evidence present and no violations → compliant
"""
from __future__ import annotations

import logging
import re
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from db.database import connection
from services.vector_store import search_logs

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Frequency: derive frequency_days from rule (DB column: text or numeric string)
# ---------------------------------------------------------------------------

_FREQUENCY_PATTERNS = [
    (re.compile(r"every\s+(\d+)\s*day", re.I), lambda m: int(m.group(1))),
    (re.compile(r"(\d+)\s*day", re.I), lambda m: int(m.group(1))),
    (re.compile(r"daily|once\s+per\s+day", re.I), lambda m: 1),
    (re.compile(r"weekly|once\s+per\s+week|every\s+week", re.I), lambda m: 7),
    (re.compile(r"every\s+(\d+)\s*week", re.I), lambda m: 7 * int(m.group(1))),
    (re.compile(r"monthly|once\s+per\s+month|every\s+month", re.I), lambda m: 30),
    (re.compile(r"every\s+(\d+)\s*month", re.I), lambda m: 30 * int(m.group(1))),
    (re.compile(r"quarterly", re.I), lambda m: 90),
    (re.compile(r"yearly|annually", re.I), lambda m: 365),
]


def _parse_frequency_text(frequency_text: str) -> Optional[int]:
    """Parse frequency rule text into max allowed gap (days). None if unparseable."""
    if not frequency_text or not frequency_text.strip():
        return None
    text = frequency_text.strip()
    for pattern, get_days in _FREQUENCY_PATTERNS:
        match = pattern.search(text)
        if match:
            try:
                return get_days(match)
            except (ValueError, IndexError):
                continue
    return None


def _get_frequency_days(frequency: Optional[str]) -> Optional[int]:
    """Derive frequency_days from rule frequency (supports normalized numeric string or legacy text)."""
    if frequency is None or not str(frequency).strip():
        return None
    text = str(frequency).strip()
    try:
        return int(text)
    except ValueError:
        pass
    return _parse_frequency_text(text)


def _extract_dates_from_evidence(evidence: List[str]) -> List[datetime]:
    """Extract dates from evidence strings. Returns sorted list of datetime (date part only)."""
    dates: List[datetime] = []
    iso = re.compile(r"\b(20\d{2})-(\d{2})-(\d{2})(?:T|\s+)?(\d{2})?:?(\d{2})?:?(\d{2})?\b")
    dmy = re.compile(r"\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b")
    month_name = re.compile(
        r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(20\d{2})|\b(\d{1,2})\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(20\d{2})\b",
        re.I,
    )
    month_map = {
        "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
        "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
    }
    for entry in evidence:
        for m in iso.finditer(entry):
            try:
                y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
                dates.append(datetime(y, mo, d))
            except (ValueError, IndexError):
                pass
        for m in dmy.finditer(entry):
            try:
                d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
                if 1 <= mo <= 12 and 1 <= d <= 31:
                    dates.append(datetime(y, mo, d))
            except (ValueError, IndexError):
                pass
        for m in month_name.finditer(entry):
            try:
                g = m.groups()
                if g[0] is None and g[2] is not None:
                    d, y = int(g[2]), int(g[4])
                    mo_str = entry[m.start() : m.end()].split()[0][:3].lower()
                    mo = month_map.get(mo_str)
                    if mo and 1 <= d <= 31:
                        dates.append(datetime(y, mo, d))
                elif g[0] is not None:
                    y = int(g[1])
                    mo_str = entry[m.start() : m.end()].split()[0][:3].lower()
                    mo = month_map.get(mo_str)
                    d = int(g[0])
                    if mo and 1 <= d <= 31:
                        dates.append(datetime(y, mo, d))
            except (ValueError, IndexError, KeyError):
                pass
    dates.sort()
    return dates


def _check_frequency_violation(evidence: List[str], frequency_days: Optional[int]) -> Optional[str]:
    """If frequency_days is set and evidence has date gaps greater than allowed, return violation message."""
    if frequency_days is None:
        return None
    dates = _extract_dates_from_evidence(evidence)
    if len(dates) < 2:
        return None
    for i in range(1, len(dates)):
        gap = (dates[i] - dates[i - 1]).days
        if gap > frequency_days:
            return f"Frequency gap exceeded: {gap} days between entries (allowed: {frequency_days} days)"
    return None


# ---------------------------------------------------------------------------
# Threshold: derive (constraint, value) from rule; check evidence values
# ---------------------------------------------------------------------------

_THRESHOLD_PATTERNS = [
    (re.compile(r">\s*([\d.]+)|exceed\s*(\d+)|above\s*(\d+)|max(?:imum)?\s*(\d+)", re.I), "max"),
    (re.compile(r"<\s*([\d.]+)|below\s*(\d+)|min(?:imum)?\s*(\d+)", re.I), "min"),
    (re.compile(r"([\d.]+)\s*°?C|([\d.]+)\s*°?F|temp(?:erature)?\s*[<>]?\s*([\d.]+)", re.I), "numeric"),
]


def _parse_threshold_text(threshold_text: str) -> Optional[Tuple[str, float]]:
    """Parse threshold text into (constraint_type, value). 'max' = must not exceed, 'min' = must not go below."""
    if not threshold_text or not threshold_text.strip():
        return None
    text = threshold_text.strip()
    for pattern, kind in _THRESHOLD_PATTERNS:
        m = pattern.search(text)
        if m:
            g = m.groups()
            num = next((float(x) for x in g if x is not None), None)
            if num is not None:
                if kind == "max":
                    return ("max", num)
                if kind == "min":
                    return ("min", num)
                if kind == "numeric":
                    return ("max", num)
    return None


def _get_threshold_parsed(threshold: Optional[str]) -> Optional[Tuple[str, float]]:
    """Derive (constraint, value) from rule threshold (supports normalized numeric string or legacy text)."""
    if threshold is None or not str(threshold).strip():
        return None
    text = str(threshold).strip()
    try:
        return ("max", float(text))
    except ValueError:
        pass
    return _parse_threshold_text(text)


def _extract_numbers_from_evidence(evidence: List[str]) -> List[float]:
    """Extract numeric values from evidence (e.g. 25.5, 30, 25°C)."""
    numbers: List[float] = []
    num_re = re.compile(r"\b(\d+\.?\d*)\s*(?:°?[CF]|mg|%|ppm)?\b", re.I)
    for entry in evidence:
        for m in num_re.finditer(entry):
            try:
                numbers.append(float(m.group(1)))
            except ValueError:
                pass
    return numbers


def _check_threshold_violation(
    evidence: List[str],
    threshold_parsed: Optional[Tuple[str, float]],
) -> Optional[str]:
    """If threshold is set and any value in evidence exceeds max or is below min, return violation message."""
    if not threshold_parsed:
        return None
    constraint, limit = threshold_parsed
    values = _extract_numbers_from_evidence(evidence)
    if not values:
        return None
    if constraint == "max":
        over = [v for v in values if v > limit]
        if over:
            return f"Threshold exceeded: value(s) {over} exceed maximum {limit}"
    elif constraint == "min":
        under = [v for v in values if v < limit]
        if under:
            return f"Threshold not met: value(s) {under} below minimum {limit}"
    return None


# ---------------------------------------------------------------------------
# Role: compare performed_by in evidence with responsible_role
# ---------------------------------------------------------------------------

def _extract_performer_from_entry(entry: str) -> Optional[str]:
    """Extract 'performed by X' or 'by X' from log entry. Returns X normalized (lower, stripped)."""
    perf = re.search(r"performed\s+by\s+([A-Za-z0-9_\s\-]+?)(?:\s+on\s+|\s*$|,|\.)", entry, re.I)
    if perf:
        return perf.group(1).strip().lower()
    by_match = re.search(r"\bby\s+([A-Za-z0-9_\s\-]+?)(?:\s+on\s+|\s*$|,|\.)", entry)
    if by_match:
        return by_match.group(1).strip().lower()
    operator = re.search(r"operator\s*[:\s]+\s*([A-Za-z0-9_\s\-]+?)(?:\s|$|,|\.)", entry, re.I)
    if operator:
        return operator.group(1).strip().lower()
    return None


def _check_role_violation(evidence: List[str], responsible_role: Optional[str]) -> Optional[str]:
    """If responsible_role is set and performed_by in evidence does not match, return violation message."""
    if not responsible_role or not str(responsible_role).strip():
        return None
    role_norm = str(responsible_role).strip().lower()
    role_words = set(role_norm.split())
    role_in_evidence = any(
        role_norm in e.lower() or role_words.intersection(set(e.lower().split())) for e in evidence
    )
    if role_in_evidence:
        return None
    performers: List[str] = []
    for entry in evidence:
        p = _extract_performer_from_entry(entry)
        if p:
            performers.append(p)
    if not performers:
        return None
    for p in performers:
        if p in role_norm or role_norm in p:
            return None
    return f"Responsible role '{responsible_role}' not reflected in evidence (found performer(s): {', '.join(performers)})"


# ---------------------------------------------------------------------------
# Main analysis
# ---------------------------------------------------------------------------

def analyze_compliance(sop_id: str, log_id: str) -> List[Dict[str, Any]]:
  """
  Analyze compliance for all rules associated with a given SOP against a specific log file.

  For each rule:
  - Retrieve activity, frequency_days (from frequency column), threshold, responsible_role.
  - Retrieve log evidence via search_logs().
  - Frequency rule: if gaps between activity dates > allowed frequency_days → potential_gap.
  - Threshold rule: if numeric value in evidence exceeds threshold → potential_gap.
  - Role rule: if performed_by in evidence does not match responsible_role → potential_gap.
  - No evidence → no_evidence. Only mark compliant when evidence exists AND no violations detected.
  - Returns detailed analysis including evidence_found and violations list.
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
    frequency_days = _get_frequency_days(frequency)
    threshold_parsed = _get_threshold_parsed(threshold)
    threshold_value = threshold_parsed[1] if threshold_parsed else None

    logger.debug(
      "compliance rule: activity=%r frequency_days=%s threshold=%s responsible_role=%r",
      activity,
      frequency_days,
      threshold_value,
      responsible_role,
    )

    rule_parts = []
    if activity:
      rule_parts.append(str(activity))
    if frequency_days is not None:
      rule_parts.append(f"(frequency: every {frequency_days} days)")
    elif frequency:
      rule_parts.append(f"(frequency: {frequency})")
    if threshold_parsed is not None:
      rule_parts.append(f"(threshold: {threshold_parsed[1]})")
    elif threshold:
      rule_parts.append(f"(threshold: {threshold})")
    rule_text = " ".join(rule_parts) if rule_parts else str(activity or "").strip()

    query = str(activity or "").strip()
    if not query:
      evidence = []
    else:
      try:
        matches = search_logs(query, k=10, log_id=log_id)
      except Exception:
        matches = []
      evidence = [text for text, _dist in matches]

    # No evidence → no_evidence
    if not evidence:
      results.append(
        {
          "rule": rule_text,
          "evidence_found": [],
          "status": "no_evidence",
          "violations": ["No log evidence found for this rule."],
        }
      )
      continue

    # Analyze evidence: run frequency, threshold, role checks
    violations: List[str] = []

    freq_v = _check_frequency_violation(evidence, frequency_days)
    if freq_v:
      violations.append(freq_v)

    thresh_v = _check_threshold_violation(evidence, threshold_parsed)
    if thresh_v:
      violations.append(thresh_v)

    role_v = _check_role_violation(evidence, responsible_role)
    if role_v:
      violations.append(role_v)

    # Only mark compliant if evidence exists and no violations detected
    if violations:
      status = "potential_gap"
    else:
      status = "compliant"

    results.append(
      {
        "rule": rule_text,
        "evidence_found": evidence,
        "status": status,
        "violations": violations,
      }
    )

  return results
