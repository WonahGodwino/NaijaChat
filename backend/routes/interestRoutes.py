from flask import Blueprint, jsonify
import psycopg2
import traceback
from instance.database import postgres_conn  # Make sure this path is correct

interest_bp = Blueprint("interest", __name__)


@interest_bp.route("/", methods=["GET"])
def get_interests():
    conn = None
    cur = None
    try:
        # Connect to PostgreSQL
        #conn = psycopg2.connect(postgres_conn)
        cur = postgres_conn.cursor()

        # Fetch interests from database
        cur.execute("SELECT id, name FROM interests")
        rows = cur.fetchall()

        # Transform into list of dicts
        interests = [{"id": row[0], "name": row[1]} for row in rows]

        return jsonify(interests), 200

    except Exception as e:
        # Optional: log this error somewhere useful
        print(f"Error fetching interests: {e}")
        traceback.print_exc()  # ✅ This shows full error + traceback in terminal
        return jsonify({"error": "Failed to fetch interests by server"}), 500

    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()
