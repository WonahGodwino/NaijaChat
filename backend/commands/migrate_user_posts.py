import click
from flask.cli import with_appcontext
from instance.database import mongo, postgres_conn

@click.command("migrate_user_posts")
@with_appcontext
def migrate_user_posts():
    """Update existing user_posts with username and avatar."""
    posts = mongo.db.user_posts.find()

    for post in posts:
        user_id = post.get("user_id")
        if not user_id:
            continue

        try:
            with postgres_conn.cursor() as cursor:
                cursor.execute("SELECT username, avatar FROM users WHERE id = %s", (user_id,))
                result = cursor.fetchone()

            if result:
                username, avatar = result

                mongo.db.user_posts.update_one(
                    {"_id": post["_id"]},
                    {"$set": {
                        "username": username,
                        "avatar": avatar
                    }}
                )
                print(f"✅ Updated post {post['_id']} with username and avatar.")
            else:
                print(f"⚠️ User {user_id} not found in PostgreSQL.")
        except Exception as e:
            print(f"❌ Error updating post for user {user_id}: {e}")
