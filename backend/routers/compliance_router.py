from __future__ import annotations

from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from db.database import get_connection
from services.compliance_engine import analyze_compliance


router = APIRouter(prefix="/compliance", tags=["compliance"])


class AnalyzeComplianceRequest(BaseModel):
    sop_id: str


@router.post("/analyze-compliance")
def analyze_compliance_endpoint(body: AnalyzeComplianceRequest) -> Dict[str, Any]:
    """
    Run compliance analysis for the given SOP: match its rules against
    ingested logs and return status per rule (compliant / potential_gap / no_evidence).
    """
    sop_id = body.sop_id.strip()
    if not sop_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="sop_id is required and cannot be empty",
        )

    conn = get_connection()
    try:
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
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to verify SOP: {exc}",
        ) from exc

    try:
        analysis_results: List[Dict[str, Any]] = analyze_compliance(sop_id)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Compliance analysis failed: {exc}",
        ) from exc

    return {"analysis_results": analysis_results}
