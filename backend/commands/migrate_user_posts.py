import click
from flask import current_app
from datetime import datetime
from instance.database import mongo, postgres_conn

@click.command("migrate_user_posts")
def migrate_user_posts_command():
    """Migrate all existing user posts by enriching them with username and avatar."""
    try:
        posts = mongo.db.user_posts.find({})

        for post in posts:
            user_id = post.get("user_id")

            # Skip if already updated
            if "username" in post and "avatar" in post:
                continue

            cursor = postgres_conn.cursor()
            cursor.execute("SELECT username, avatar FROM users WHERE id = %s", (user_id,))
            user_data = cursor.fetchone()
            cursor.close()

            if user_data:
                username, avatar = user_data
                mongo.db.user_posts.update_one(
                    {"_id": post["_id"]},
                    {"$set": {
                        "username": username,
                        "avatar": avatar,
                        "date_post_modified": datetime.utcnow()
                    }}
                )
                print(f"✅ Updated post by user {user_id}")
            else:
                print(f"⚠️ User ID {user_id} not found in PostgreSQL!")

        print("✅ Migration complete.")
    except Exception as e:
        print(f"❌ Migration failed: {e}")
