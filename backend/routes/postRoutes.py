import logging
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from instance.database import mongo, postgres_conn
from datetime import datetime
from bson import ObjectId
from redis_utils import get_user_profile, cache_user_data
from instance.database import mongo


#from flask import Blueprint, jsonify
#from instance.database import mongo

post_bp = Blueprint("posts", __name__)

# ✅ Setup logging
logging.basicConfig(level=logging.DEBUG)

# ✅ GET: Fetch All Posts
@post_bp.route("/", methods=["GET"])
def get_all_posts():
    try:
        posts_cursor = mongo.db.user_posts.find()
        posts_list = list(posts_cursor)

        print("🔍 Posts fetched:", posts_list)

        for post in posts_list:
            post["_id"] = str(post["_id"])
            post["date_post_created"] = post["date_post_created"].isoformat()
            post["date_post_modified"] = post["date_post_modified"].isoformat()

        return jsonify({"success": True, "posts": posts_list}), 200
    except Exception as e:
        print(f"❌ Error fetching posts: {e}")
        return jsonify({"success": False, "error": "Failed to fetch posts"}), 500


# ✅ POST: Create New Post
@post_bp.route("/create", methods=["POST"])
@jwt_required()
def create_post():
    """API to create a post"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        post_text = data.get("post")

        if not post_text:
            logging.warning("⚠️ Post content is missing!")
            return jsonify({"error": "Post content is required!"}), 400

        # ✅ Try to get username & avatar from Redis first
        user_profile = get_user_profile(user_id)

        if not user_profile:
            logging.info("📡 User profile not found in Redis, fetching from PostgreSQL...")
            user_profile = cache_user_data(user_id)

        if not user_profile:
            logging.error("❌ User not found in PostgreSQL or Redis!")
            return jsonify({"error": "User not found!"}), 404

        username = user_profile.get("username")
        avatar = user_profile.get("avatar")

        post_data = {
            "user_id": user_id,
            "username": username,
            "avatar": avatar,
            "post": post_text,
            "post_id": str(ObjectId()),
            "date_post_created": datetime.utcnow(),
            "date_post_modified": datetime.utcnow(),
        }

        logging.info(f"✅ Preparing to insert post: {post_data}")
        result = mongo.db.user_posts.insert_one(post_data)

        if not result.inserted_id:
            logging.error("❌ MongoDB insert failed!")
            return jsonify({"error": "Failed to save post!"}), 500

        logging.info(f"✅ Post successfully inserted with ID: {result.inserted_id}")
        return jsonify({"message": "Post created successfully!", "post": post_data}), 201

    except Exception as e:
        logging.error(f"❌ Error creating post: {e}")
        return jsonify({"error": "Internal Server Error", "details": str(e)}), 500
