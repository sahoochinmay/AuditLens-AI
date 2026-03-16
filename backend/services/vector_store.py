from __future__ import annotations

import pickle
from pathlib import Path
from typing import List, Optional, Tuple

import faiss
import numpy as np
from sentence_transformers import SentenceTransformer


# Directory for persisting FAISS indexes and log text metadata
_VECTOR_STORE_DIR = Path(__file__).resolve().parent.parent / "vector_store"

# Initialize embedding model once at import time
_model = SentenceTransformer("all-MiniLM-L6-v2")
_embedding_dim: int = _model.get_sentence_embedding_dimension()

# In-memory fallback when no log_id is passed to search_logs
_index: Optional[faiss.IndexFlatL2] = None
_log_texts: List[str] = []
_current_log_id: Optional[str] = None


def _ensure_vector_store_dir() -> Path:
  _VECTOR_STORE_DIR.mkdir(parents=True, exist_ok=True)
  return _VECTOR_STORE_DIR


def create_log_index(
  log_texts: List[str],
  log_id: Optional[str] = None,
) -> faiss.IndexFlatL2:
  """
  Create a FAISS index for the given log texts, optionally persist by log_id.

  - Generates embeddings using all-MiniLM-L6-v2
  - When log_id is provided: saves index and log texts under backend/vector_store/
  - Also keeps the index in memory for backward-compatible search without log_id
  """
  global _index, _log_texts, _current_log_id

  _log_texts = list(log_texts)
  _current_log_id = log_id

  if not _log_texts:
    index = faiss.IndexFlatL2(_embedding_dim)
    _index = index
    if log_id:
      _ensure_vector_store_dir()
      index_path = _VECTOR_STORE_DIR / f"log_{log_id}.index"
      faiss.write_index(index, str(index_path))
      texts_path = _VECTOR_STORE_DIR / f"log_{log_id}_texts.pkl"
      with open(texts_path, "wb") as f:
        pickle.dump(_log_texts, f)
    return index

  embeddings = _model.encode(_log_texts, convert_to_numpy=True, normalize_embeddings=True)
  embeddings = embeddings.astype("float32")

  index = faiss.IndexFlatL2(_embedding_dim)
  index.add(embeddings)

  _index = index

  if log_id:
    _ensure_vector_store_dir()
    index_path = _VECTOR_STORE_DIR / f"log_{log_id}.index"
    faiss.write_index(index, str(index_path))
    texts_path = _VECTOR_STORE_DIR / f"log_{log_id}_texts.pkl"
    with open(texts_path, "wb") as f:
      pickle.dump(_log_texts, f)

  return index


def load_log_index(log_id: str) -> Tuple[faiss.Index, List[str]]:
  """
  Load a persisted FAISS index and its log texts from disk.

  Returns (index, log_texts). Raises FileNotFoundError if the index or texts file is missing.
  """
  _ensure_vector_store_dir()
  index_path = _VECTOR_STORE_DIR / f"log_{log_id}.index"
  texts_path = _VECTOR_STORE_DIR / f"log_{log_id}_texts.pkl"

  if not index_path.exists():
    raise FileNotFoundError(f"FAISS index not found: {index_path}")
  if not texts_path.exists():
    raise FileNotFoundError(f"Log texts file not found: {texts_path}")

  index = faiss.read_index(str(index_path))
  with open(texts_path, "rb") as f:
    log_texts = pickle.load(f)

  return index, log_texts


def search_logs(
  query: str,
  k: int = 5,
  log_id: Optional[str] = None,
) -> List[Tuple[str, float]]:
  """
  Search logs by semantic similarity.

  - If log_id is provided: loads that log's FAISS index and texts from disk and searches.
  - If log_id is not provided: uses the in-memory index (last create_log_index without/with id).
  """
  if not query.strip():
    return []

  if log_id:
    index, log_texts = load_log_index(log_id)
  else:
    if _index is None or _index.ntotal == 0:
      raise RuntimeError(
        "Log index is empty. Call create_log_index() first or pass log_id to search a persisted index."
      )
    index = _index
    log_texts = _log_texts

  query_emb = _model.encode([query], convert_to_numpy=True, normalize_embeddings=True)
  query_emb = query_emb.astype("float32")

  distances, indices = index.search(query_emb, k)

  results: List[Tuple[str, float]] = []
  for idx, dist in zip(indices[0], distances[0]):
    if idx < 0 or idx >= len(log_texts):
      continue
    results.append((log_texts[idx], float(dist)))

  return results
