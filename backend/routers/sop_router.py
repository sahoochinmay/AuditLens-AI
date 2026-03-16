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
  List uploaded SOP documents with basic metadata.
  """
  try:
    with connection() as conn:
      with conn:
        with conn.cursor() as cur:
          cur.execute(
            """
            SELECT sop_id, sop_name, file_type, upload_date
            FROM auditlens.sop_documents
            ORDER BY upload_date DESC
            """
          )
          rows = cur.fetchall()
  except Exception as exc:  # noqa: BLE001
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=f"Failed to fetch SOP documents: {exc}",
    ) from exc

  results: List[Dict[str, Any]] = []
  for sop_id, sop_name, file_type, upload_date in rows:
    results.append(
      {
        "sop_id": str(sop_id),
        "sop_name": sop_name,
        "file_type": file_type,
        "upload_date": upload_date.isoformat() if upload_date is not None else None,
      }
    )

  return results

