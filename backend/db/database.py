import os
from contextlib import contextmanager
from typing import Generator, Optional

import psycopg2
from dotenv import load_dotenv


load_dotenv()

_connection: Optional[psycopg2.extensions.connection] = None


def get_connection() -> psycopg2.extensions.connection:
  """
  Return a new connection. Prefer using connection() context manager so the
  connection is closed when done and not shared across requests (avoids
  "connection cannot be re-entered recursively" under concurrent load).
  """
  database_url = os.getenv("DATABASE_URL")
  if not database_url:
    raise RuntimeError("DATABASE_URL is not set in environment/.env")
  return psycopg2.connect(database_url)


@contextmanager
def connection() -> Generator[psycopg2.extensions.connection, None, None]:
  """
  Yield a new connection and close it on exit. Use this in request handlers
  so each request gets its own connection and concurrent requests don't
  share one (which causes re-entrancy errors).
  """
  conn = get_connection()
  try:
    yield conn
  finally:
    conn.close()


