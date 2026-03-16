from __future__ import annotations

import json
import os
import re
from typing import Any, Dict, List

from dotenv import load_dotenv
from groq import Groq


load_dotenv()

_client: Groq | None = None

# Groq recommended replacement for deprecated llama3-8b-8192 (see console.groq.com/docs/deprecations)
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")

# Max SOP characters to send (avoids 413 / TPM limits; ~4 chars/token, leave room for prompt)
MAX_SOP_CHARS = int(os.getenv("GROQ_MAX_SOP_CHARS", "12000"))

EXTRACTION_PROMPT = (
  "You are a senior pharmaceutical compliance auditor. Given the text of a "
  "Standard Operating Procedure (SOP), extract a structured list of compliance "
  "monitoring rules.\n\n"
  "Return ONLY valid JSON: a single JSON array of rule objects. No markdown, no "
  "explanations, no text before or after the JSON.\n\n"
  "Each object in the array must have exactly these keys (use empty string if unknown):\n"
  '- "activity"\n'
  '- "frequency"\n'
  '- "threshold"\n'
  '- "responsible_role"\n'
  '- "severity"\n\n'
  "Example format:\n"
  "[\n"
  '  {"activity": "...", "frequency": "...", "threshold": "...", '
  '"responsible_role": "...", "severity": "..."}\n'
  "]\n\n"
  "SOP TEXT:\n"
)


def _get_client() -> Groq:
  global _client
  if _client is None:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
      raise RuntimeError(
        "GROQ_API_KEY is not set. Set GROQ_API_KEY in the backend .env file."
      )
    _client = Groq(api_key=api_key)
  return _client


def extract_json_from_response(content: str) -> Any:
  """
  Extract a JSON array (preferred) or object from LLM output,
  even if wrapped in extra explanatory text.

  Uses regular expressions to locate a JSON array first, then
  falls back to objects. Raises a ValueError if no JSON can be
  parsed from the response text.
  """
  content = content.strip()
  if not content:
    raise ValueError("Empty LLM response; no JSON to parse.")

  # Prefer top-level array for rules.
  start_arr = content.find("[")
  start_obj = content.find("{")

  def try_parse(s: str) -> Any | None:
    try:
      return json.loads(s)
    except json.JSONDecodeError:
      return None

  # If we have a clean array start, try to find matching bracket.
  if start_arr != -1:
    depth = 0
    for i in range(start_arr, len(content)):
      if content[i] == "[":
        depth += 1
      elif content[i] == "]":
        depth -= 1
        if depth == 0:
          parsed = try_parse(content[start_arr : i + 1])
          if isinstance(parsed, list):
            return parsed
          break

  # Try to extract object with "rules" key.
  if start_obj != -1:
    depth = 0
    for i in range(start_obj, len(content)):
      if content[i] in "{[":
        depth += 1
      elif content[i] in "}]":
        depth -= 1
        if depth == 0:
          parsed = try_parse(content[start_obj : i + 1])
          if isinstance(parsed, dict) and "rules" in parsed:
            return parsed["rules"]
          if isinstance(parsed, list):
            return parsed
          break

  # Last resort: regex for [...] or {...} and parse first successful.
  for pattern in (r"\[[\s\S]*\]", r"\{[\s\S]*\}"):
    match = re.search(pattern, content)
    if match:
      parsed = try_parse(match.group(0))
      if parsed is not None:
        if isinstance(parsed, list):
          return parsed
        if isinstance(parsed, dict) and "rules" in parsed:
          return parsed["rules"]

  raise ValueError("No JSON array or object found in LLM response.")


def extract_rules_from_sop(sop_text: str) -> List[Dict[str, Any]]:
  """
  Use Groq LLM to extract structured compliance rules from SOP text.

  Returns a list of dicts with keys: activity, frequency, threshold,
  responsible_role, severity.

  Raises RuntimeError if the API key is missing or rule extraction fails.
  """
  if not sop_text or not sop_text.strip():
    return []

  # Truncate to stay under Groq token/request limits (e.g. 6000 TPM on-demand)
  if len(sop_text) > MAX_SOP_CHARS:
    sop_text = sop_text[:MAX_SOP_CHARS] + "\n\n[Document truncated for API limit.]"

  client = _get_client()

  user_content = EXTRACTION_PROMPT + sop_text

  try:
    response = client.chat.completions.create(
      model=GROQ_MODEL,
      messages=[{"role": "user", "content": user_content}],
      temperature=0.2,
      max_tokens=2048,
    )
  except Exception as exc:
    raise RuntimeError(
      f"Rule extraction failed: Groq API request failed: {exc}"
    ) from exc

  content = (
    (response.choices[0].message.content if response.choices else None) or ""
  ).strip()
  if not content:
    raise RuntimeError(
      "Rule extraction failed: model returned empty response."
    )

  try:
    rules_data = extract_json_from_response(content)
  except ValueError as exc:
    raise RuntimeError(
      "Rule extraction failed: could not parse valid JSON from model response. "
      "Model must return a JSON array of rule objects."
    ) from exc
  if not isinstance(rules_data, list):
    raise RuntimeError(
      "Rule extraction failed: expected a JSON array of rules."
    )

  normalized: List[Dict[str, Any]] = []
  for rule in rules_data:
    if not isinstance(rule, dict):
      continue
    normalized.append(
      {
        "activity": rule.get("activity", "") or "",
        "frequency": rule.get("frequency", "") or "",
        "threshold": rule.get("threshold", "") or "",
        "responsible_role": rule.get("responsible_role", "") or "",
        "severity": rule.get("severity", "") or "",
      }
    )

  return normalized
