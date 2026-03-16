from __future__ import annotations

import uuid
from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, UploadFile, status

from db.database import connection
from services.rule_extractor import extract_rules_from_sop
from services.sop_parser import extract_text


router = APIRouter(prefix="/sop", tags=["sop"])


@router.post("/upload-sop")
async def upload_sop(file: UploadFile) -> Dict[str, Any]:
  if not file.filename:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail="No file uploaded",
    )

  file_bytes = await file.read()
  if not file_bytes:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail="Uploaded file is empty",
    )

  # Derive file type from content type or file extension.
  content_type = (file.content_type or "").lower()
  filename = file.filename
  ext = ""
  if "." in filename:
    ext = filename.rsplit(".", 1)[-1].lower()

  if "pdf" in content_type or ext == "pdf":
    file_type = "pdf"
  elif "word" in content_type or ext == "docx":
    file_type = "docx"
  elif "text" in content_type or ext in {"txt", "text"}:
    file_type = "txt"
  else:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail=f"Unsupported file type: {content_type or ext}",
    )

  sop_id = uuid.uuid4()

  try:
    with connection() as conn:
      with conn:
        with conn.cursor() as cur:
          # Store the SOP document.
          cur.execute(
            """
            INSERT INTO auditlens.sop_documents (
              sop_id, sop_name, file_type, file_data
            )
            VALUES (%s, %s, %s, %s)
            """,
            (str(sop_id), filename, file_type, file_bytes),
          )

      # Extract text and rules after the SOP is stored.
      try:
        sop_text = extract_text(file_bytes, file_type=file_type)
      except ValueError as exc:
        raise HTTPException(
          status_code=status.HTTP_400_BAD_REQUEST,
          detail=str(exc),
        ) from exc

      rules = extract_rules_from_sop(sop_text)

      rules_extracted = len(rules)

      if rules_extracted:
        with conn:
          with conn.cursor() as cur:
            for rule in rules:
              cur.execute(
                """
                INSERT INTO auditlens.sop_rules (
                  rule_id,
                  sop_id,
                  activity,
                  frequency,
                  threshold,
                  responsible_role,
                  severity
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                  str(uuid.uuid4()),
                  str(sop_id),
                  rule.get("activity"),
                  rule.get("frequency"),
                  rule.get("threshold"),
                  rule.get("responsible_role"),
                  rule.get("severity"),
                ),
              )
  except HTTPException:
    # Let FastAPI handle HTTP errors we raised explicitly.
    raise
  except Exception as exc:  # noqa: BLE001
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=f"Failed to process SOP: {exc}",
    ) from exc

  return {"sop_id": str(sop_id), "rules_extracted": rules_extracted}


@router.get("/sops")
def list_sops() -> List[Dict[str, Any]]:
  """
  List uploaded SOP documents with basic metadata and rules count.
  """
  try:
    with connection() as conn:
      with conn:
        with conn.cursor() as cur:
          cur.execute(
            """
            SELECT d.sop_id, d.sop_name, d.file_type, d.upload_date,
                   COALESCE(r.rules_count, 0) AS rules_count
            FROM auditlens.sop_documents d
            LEFT JOIN (
              SELECT sop_id, COUNT(*)::int AS rules_count
              FROM auditlens.sop_rules
              GROUP BY sop_id
            ) r ON d.sop_id = r.sop_id
            ORDER BY d.upload_date DESC
            """
          )
          rows = cur.fetchall()
  except Exception as exc:  # noqa: BLE001
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=f"Failed to fetch SOP documents: {exc}",
    ) from exc

  results: List[Dict[str, Any]] = []
  for sop_id, sop_name, file_type, upload_date, rules_count in rows:
    results.append(
      {
        "sop_id": str(sop_id),
        "sop_name": sop_name,
        "file_type": file_type,
        "upload_date": upload_date.isoformat() if upload_date is not None else None,
        "rules_count": rules_count,
      }
    )

  return results


@router.get("/sops/{sop_id}")
def get_sop_with_rules(sop_id: str) -> Dict[str, Any]:
  """
  Get a single SOP document with all its extracted rules.
  """
  try:
    with connection() as conn:
      with conn:
        with conn.cursor() as cur:
          cur.execute(
            """
            SELECT sop_id, sop_name, file_type, upload_date
            FROM auditlens.sop_documents
            WHERE sop_id = %s
            """,
            (sop_id,),
          )
          row = cur.fetchone()
    if not row:
      raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"SOP with id {sop_id!r} not found",
      )

    sop_id_val, sop_name, file_type, upload_date = row

    with connection() as conn:
      with conn:
        with conn.cursor() as cur:
          cur.execute(
            """
            SELECT rule_id, activity, frequency, threshold, responsible_role, severity
            FROM auditlens.sop_rules
            WHERE sop_id = %s
            ORDER BY created_at
            """,
            (sop_id,),
          )
          rule_rows = cur.fetchall()
  except HTTPException:
    raise
  except Exception as exc:  # noqa: BLE001
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=f"Failed to fetch SOP: {exc}",
    ) from exc

  rules: List[Dict[str, Any]] = []
  for rule_id, activity, frequency, threshold, responsible_role, severity in rule_rows:
    rules.append(
      {
        "rule_id": str(rule_id),
        "activity": activity or "",
        "frequency": frequency or "",
        "threshold": threshold or "",
        "responsible_role": responsible_role or "",
        "severity": severity or "",
      }
    )

  return {
    "sop_id": str(sop_id_val),
    "sop_name": sop_name,
    "file_type": file_type,
    "upload_date": upload_date.isoformat() if upload_date is not None else None,
    "rules": rules,
  }

