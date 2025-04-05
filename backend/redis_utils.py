import redis
import os
from dotenv import load_dotenv
from instance.database import postgres_conn

# Load environment variables
load_dotenv()

# Redis config from .env
REDIS_HOST = os.getenv("REDIS_HOST")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
REDIS_DB = int(os.getenv("REDIS_DB", 0))
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD")  # Optional

# Connect to Redis
redis_client = redis.Redis(
    host=REDIS_HOST,
    port=REDIS_PORT,
    db=REDIS_DB,
    password=REDIS_PASSWORD,
    decode_responses=True
)

def cache_user_data(user_id):
    """Fetch and cache user's username and avatar from PostgreSQL"""
    try:
        with postgres_conn.cursor() as cursor:
            cursor.execute("SELECT username, avatar FROM users WHERE id = %s", (user_id,))
            user = cursor.fetchone()

        if user:
            user_profile = {"username": user[0], "avatar": user[1]}
            redis_client.hset(f"user:{user_id}", mapping=user_profile)
            return user_profile
    except Exception as e:
        print(f"❌ Error caching user data: {e}")
    return None

def get_user_profile(user_id):
    """Retrieve user profile from Redis, or cache from PostgreSQL if missing"""
    try:
        user_profile = redis_client.hgetall(f"user:{user_id}")
        if user_profile:
            return user_profile

        # Auto-trigger fallback and caching
        print(f"⚠️ Cache miss for user:{user_id} — fetching from PostgreSQL...")
        return cache_user_data(user_id)
        
    except Exception as e:
        print(f"❌ Redis lookup failed: {e}")
        return None
