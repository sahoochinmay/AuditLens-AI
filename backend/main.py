from fastapi import FastAPI

app = FastAPI(
  title="AuditLens AI API",
  description=(
    "AI-powered SOP compliance and inspection readiness platform that analyzes "
    "SOP documents and operational logs to detect compliance gaps."
  ),
  version="0.1.0",
)


@app.get("/health")
def health_check():
  return {"status": "ok"}

