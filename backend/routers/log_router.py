from __future__ import annotations

import uuid
from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, UploadFile, status

from db.database import connection
from services.log_parser import parse_log_file
from services.vector_store import create_log_index, load_log_index


router = APIRouter(prefix="/logs", tags=["logs"])


@router.post("/upload-logs")
async def upload_logs(file: UploadFile) -> Dict[str, Any]:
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

  # Detect file type based on content type and extension.
  content_type = (file.content_type or "").lower()
  filename = file.filename
  ext = ""
  if "." in filename:
    ext = filename.rsplit(".", 1)[-1].lower()

  if "csv" in content_type or ext == "csv":
    file_type = "csv"
  elif "excel" in content_type or "spreadsheet" in content_type or ext in {"xlsx"}:
    file_type = "xlsx"
  else:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail=f"Unsupported log file type: {content_type or ext}",
    )

  log_id = uuid.uuid4()

  try:
    with connection() as conn:
      with conn:
        with conn.cursor() as cur:
          cur.execute(
            """
            INSERT INTO auditlens.log_files (log_id, file_name, file_type)
            VALUES (%s, %s, %s)
            """,
            (str(log_id), filename, file_type),
          )
  except Exception as exc:  # noqa: BLE001
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=f"Failed to store log metadata: {exc}",
    ) from exc

  try:
    log_texts = parse_log_file(file_bytes, file_type=file_type)
  except ValueError as exc:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail=str(exc),
    ) from exc
  except Exception as exc:  # noqa: BLE001
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=f"Failed to parse log file: {exc}",
    ) from exc

  try:
    create_log_index(log_texts, log_id=str(log_id))
  except Exception as exc:  # noqa: BLE001
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=f"Failed to build log search index: {exc}",
    ) from exc

  return {"log_id": str(log_id), "logs_processed": len(log_texts)}


@router.get("")
def list_logs() -> List[Dict[str, Any]]:
  """
  List uploaded log files (metadata only).
  """
  try:
    with connection() as conn:
      with conn:
        with conn.cursor() as cur:
          cur.execute(
            """
            SELECT log_id, file_name, file_type, upload_date
            FROM auditlens.log_files
            ORDER BY upload_date DESC
            """
          )
          rows = cur.fetchall()
  except Exception as exc:  # noqa: BLE001
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=f"Failed to fetch log files: {exc}",
    ) from exc

  return [
    {
      "log_id": str(log_id),
      "file_name": file_name,
      "file_type": file_type,
      "upload_date": upload_date.isoformat() if upload_date is not None else None,
    }
    for log_id, file_name, file_type, upload_date in rows
  ]


@router.get("/{log_id}")
def get_log_with_entries(log_id: str) -> Dict[str, Any]:
  """
  Get a single log file with its parsed entries (from vector store).
  """
  try:
    with connection() as conn:
      with conn:
        with conn.cursor() as cur:
          cur.execute(
            """
            SELECT log_id, file_name, file_type, upload_date
            FROM auditlens.log_files
            WHERE log_id = %s
            """,
            (log_id,),
          )
          row = cur.fetchone()
    if not row:
      raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Log with id {log_id!r} not found",
      )

    log_id_val, file_name, file_type, upload_date = row

    try:
      _, log_texts = load_log_index(log_id)
    except FileNotFoundError:
      log_texts = []

  except HTTPException:
    raise
  except Exception as exc:  # noqa: BLE001
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=f"Failed to fetch log: {exc}",
    ) from exc

  return {
    "log_id": str(log_id_val),
    "file_name": file_name,
    "file_type": file_type,
    "upload_date": upload_date.isoformat() if upload_date is not None else None,
    "entries": list(log_texts),
  }

