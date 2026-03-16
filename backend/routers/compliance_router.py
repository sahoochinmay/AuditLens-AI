from __future__ import annotations

from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from db.database import connection
from services.compliance_engine import analyze_compliance


router = APIRouter(prefix="/compliance", tags=["compliance"])


class AnalyzeComplianceRequest(BaseModel):
    sop_id: str
    log_id: str


@router.post("/analyze-compliance")
def analyze_compliance_endpoint(body: AnalyzeComplianceRequest) -> Dict[str, Any]:
    """
    Run compliance analysis for the given SOP against a specific log file:
    match its rules against that log index and return status per rule.
    """
    sop_id = body.sop_id.strip()
    log_id = body.log_id.strip()
    if not sop_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="sop_id is required and cannot be empty",
        )
    if not log_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="log_id is required and cannot be empty",
        )

    try:
        with connection() as conn:
            with conn:
                with conn.cursor() as cur:
                    cur.execute(
                        "SELECT 1 FROM auditlens.sop_documents WHERE sop_id = %s",
                        (sop_id,),
                    )
                    if cur.fetchone() is None:
                        raise HTTPException(
                            status_code=status.HTTP_404_NOT_FOUND,
                            detail=f"SOP with id {sop_id!r} not found",
                        )
                    cur.execute(
                        "SELECT 1 FROM auditlens.log_files WHERE log_id = %s",
                        (log_id,),
                    )
                    if cur.fetchone() is None:
                        raise HTTPException(
                            status_code=status.HTTP_404_NOT_FOUND,
                            detail=f"Log file with id {log_id!r} not found",
                        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to verify SOP or log: {exc}",
        ) from exc

    try:
        analysis_results: List[Dict[str, Any]] = analyze_compliance(sop_id, log_id)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Compliance analysis failed: {exc}",
        ) from exc

    return {"analysis_results": analysis_results}
