import logging
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from instance.database import mongo, postgres_conn
from datetime import datetime
from bson import ObjectId
from redis_utils import get_user_profile, cache_user_data
from instance.database import mongo

post_bp = Blueprint("posts", __name__)

# ✅ Setup logging
logging.basicConfig(level=logging.DEBUG)

# ✅ GET: Fetch All Posts with Pagination
@post_bp.route("/", methods=["GET"])
def get_all_posts():
    try:
        # Get the page and limit from query parameters (default to page 1 and limit 10)
        page = int(request.args.get("page", 1))  # Default page is 1
        limit = int(request.args.get("limit", 10))  # Default limit is 10

        # Ensure valid values for page and limit
        if page < 1 or limit < 1:
            return jsonify({"success": False, "error": "Invalid page or limit value"}), 400

        # Calculate the number of posts to skip
        skip = (page - 1) * limit

        # Fetch the total count of posts
        total_count = mongo.db.user_posts.count_documents({})

        # Fetch the posts for the current page
        posts_cursor = mongo.db.user_posts.find({}).skip(skip).limit(limit)
        posts_list = list(posts_cursor)

        # Process posts
        for post in posts_list:
            post["_id"] = str(post["_id"])
            post["date_post_created"] = post["date_post_created"].isoformat()
            post["date_post_modified"] = post["date_post_modified"].isoformat()

        # Calculate total number of pages
        total_pages = (total_count // limit) + (1 if total_count % limit else 0)

        # Return the posts and pagination information
        return jsonify({
            "success": True,
            "posts": posts_list,
            "total_count": total_count,
            "total_pages": total_pages,
            "current_page": page,
            "limit": limit
        }), 200

    except Exception as e:
        logging.error(f"❌ Error fetching posts: {e}")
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
