from __future__ import annotations

from typing import List, Optional, Tuple

import faiss
import numpy as np
from sentence_transformers import SentenceTransformer


# Initialize embedding model once at import time
_model = SentenceTransformer("all-MiniLM-L6-v2")
_embedding_dim: int = _model.get_sentence_embedding_dimension()

_index: Optional[faiss.IndexFlatL2] = None
_log_texts: List[str] = []


def create_log_index(log_texts: List[str]) -> faiss.IndexFlatL2:
  """
  Create an in-memory FAISS index for the given log texts.

  - Generates embeddings using all-MiniLM-L6-v2
  - Stores the index and texts in module-level globals for later search
  """
  global _index, _log_texts

  _log_texts = list(log_texts)

  if not _log_texts:
    # Empty index
    _index = faiss.IndexFlatL2(_embedding_dim)
    return _index

  embeddings = _model.encode(_log_texts, convert_to_numpy=True, normalize_embeddings=True)
  embeddings = embeddings.astype("float32")

  index = faiss.IndexFlatL2(_embedding_dim)
  index.add(embeddings)

  _index = index
  return index


def search_logs(query: str, k: int = 5) -> List[Tuple[str, float]]:
  """
  Search the FAISS index for logs most similar to the query.

  Returns a list of (log_text, distance) tuples.
  """
  if _index is None or _index.ntotal == 0:
    raise RuntimeError("Log index is empty. Call create_log_index() first.")

  if not query.strip():
    return []

  query_emb = _model.encode([query], convert_to_numpy=True, normalize_embeddings=True)
  query_emb = query_emb.astype("float32")

  distances, indices = _index.search(query_emb, k)

  results: List[Tuple[str, float]] = []
  for idx, dist in zip(indices[0], distances[0]):
    if idx < 0 or idx >= len(_log_texts):
      continue
    results.append((_log_texts[idx], float(dist)))

  return results

