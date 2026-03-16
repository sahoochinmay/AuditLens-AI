from fastapi import FastAPI

app = FastAPI(title="Sample FastAPI Backend", version="0.1.0")


@app.get("/health", tags=["system"])
def health_check():
  return {"status": "ok"}


@app.get("/", tags=["root"])
def read_root():
  return {"message": "Hello from FastAPI backend"}

