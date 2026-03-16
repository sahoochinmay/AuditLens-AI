from pathlib import Path
import sys

from db.database import get_connection


def main() -> None:
  schema_path = Path(__file__).with_name("schema.sql")

  if not schema_path.exists():
    print(f"Schema file not found: {schema_path}")
    sys.exit(1)

  sql = schema_path.read_text(encoding="utf-8")

  conn = get_connection()
  try:
    with conn:
      with conn.cursor() as cur:
        cur.execute(sql)
    print("Database initialized successfully")
  except Exception as exc:  # noqa: BLE001
    print(f"Failed to initialize database: {exc}")
    sys.exit(1)


if __name__ == "__main__":
  main()

