from __future__ import annotations

from io import BytesIO

from docx import Document
from pypdf import PdfReader


def _extract_pdf_text(file_bytes: bytes) -> str:
  reader = PdfReader(BytesIO(file_bytes))
  parts: list[str] = []

  for page in reader.pages:
    text = page.extract_text() or ""
    parts.append(text)

  return "\n".join(parts).strip()


def _extract_docx_text(file_bytes: bytes) -> str:
  document = Document(BytesIO(file_bytes))
  parts: list[str] = []

  for para in document.paragraphs:
    parts.append(para.text)

  return "\n".join(parts).strip()


def _extract_txt_text(file_bytes: bytes) -> str:
  # Try UTF‑8 first, then fall back to latin‑1 to avoid hard failures.
  try:
    return file_bytes.decode("utf-8").strip()
  except UnicodeDecodeError:
    return file_bytes.decode("latin-1").strip()


def extract_text(file_bytes: bytes, file_type: str) -> str:
  """
  Extract plain text content from SOP files.

  Supported file types:
  - 'pdf'
  - 'docx'
  - 'txt'
  """
  normalized = file_type.lower().lstrip(".")

  if normalized == "pdf":
    return _extract_pdf_text(file_bytes)

  if normalized == "docx":
    return _extract_docx_text(file_bytes)

  if normalized in {"txt", "text"}:
    return _extract_txt_text(file_bytes)

  raise ValueError(f"Unsupported file type for text extraction: {file_type!r}")

