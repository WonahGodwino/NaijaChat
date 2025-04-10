import logging
from datetime import datetime
from instance.database import mongo, postgres_conn
from redis_utils import get_user_profile

def migrate_user_posts():
    collection = mongo.db.user_posts
    all_posts = collection.find()

    updated_count = 0
    for post in all_posts:
        user_id = post.get("user_id")
        if not user_id:
            continue

        profile = get_user_profile(user_id)
        if not profile:
            continue  # Skip if no user data available

        update_fields = {
            "username": profile.get("username"),
            "avatar": profile.get("avatar"),
            "date_post_modified": datetime.utcnow()
        }

        result = collection.update_one(
            {"_id": post["_id"]},
            {"$set": update_fields}
        )
        if result.modified_count:
            updated_count += 1

    logging.info(f"✅ Migration complete. Updated {updated_count} posts.")
