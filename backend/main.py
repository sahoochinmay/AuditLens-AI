from fastapi import FastAPI

from routers.compliance_router import router as compliance_router
from routers.log_router import router as log_router
from routers.sop_router import router as sop_router

app = FastAPI(
  title="AuditLens AI API",
  description=(
    "AI-powered SOP compliance and inspection readiness platform that analyzes "
    "SOP documents and operational logs to detect compliance gaps."
  ),
  version="0.1.0",
)

app.include_router(sop_router)
app.include_router(log_router)
app.include_router(compliance_router)


@app.get("/health")
def health_check():
  return {"status": "ok"}

