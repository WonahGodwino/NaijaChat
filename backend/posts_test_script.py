# test_mongo_connection.py

from pymongo import MongoClient
from pprint import pprint

# ✅ Use your custom MongoDB URI
MONGO_URI = "mongodb://127.0.0.1:27017/scanapp"

try:
    # ✅ Connect to MongoDB
    client = MongoClient(MONGO_URI)

    # ✅ Since DB name is embedded in URI, no need to specify separately
    db = client.get_default_database()

    # ✅ List all collections
    print("📚 Collections in scanapp DB:")
    collections = db.list_collection_names()
    pprint(collections)

    # ✅ Print all documents in user_posts
    print("\n📝 Documents in user_posts collection:")
    posts = list(db["user_posts"].find())

    if not posts:
        print("⚠️ No posts found in user_posts collection.")
    else:
        for post in posts:
            pprint(post)

except Exception as e:
    print(f"❌ Error connecting to MongoDB: {e}")
