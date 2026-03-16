from db.database import get_connection


def main() -> None:
  conn = get_connection()
  try:
    print("Database connected successfully")
  finally:
    if conn and conn.closed == 0:
      conn.close()


if __name__ == "__main__":
  main()

