# Sample FastAPI backend

## Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate  # On Windows
pip install -r requirements.txt
```

## Run dev server

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Then open:

- `http://localhost:8000/` – root endpoint
- `http://localhost:8000/health` – health check
- `http://localhost:8000/docs` – interactive Swagger UI

