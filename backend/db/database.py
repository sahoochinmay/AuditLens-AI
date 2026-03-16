import os
from typing import Optional

import psycopg2
from dotenv import load_dotenv


load_dotenv()

_connection: Optional[psycopg2.extensions.connection] = None


def get_connection() -> psycopg2.extensions.connection:
  """
  Lazily create and return a reusable psycopg2 connection.
  """
  global _connection

  if _connection is not None and _connection.closed == 0:
    return _connection

  database_url = os.getenv("DATABASE_URL")

  if not database_url:
    raise RuntimeError("DATABASE_URL is not set in environment/.env")

  try:
    _connection = psycopg2.connect(database_url)
    print("PostgreSQL connection established")
    return _connection
  except Exception as exc:  # noqa: BLE001
    print(f"Failed to connect to PostgreSQL: {exc}")
    raise


