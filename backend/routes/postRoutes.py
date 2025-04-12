import os
import logging
from flask import Blueprint, request, jsonify, current_app, url_for
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from instance.database import mongo
from datetime import datetime
from bson import ObjectId
from redis_utils import get_user_profile, cache_user_data

post_bp = Blueprint("posts", __name__)
logging.basicConfig(level=logging.DEBUG)

# Configuration
UPLOAD_FOLDER = "static/uploads"
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}

# Ensure upload folder exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# ✅ GET: Fetch All Posts with Pagination
@post_bp.route("/", methods=["GET"])
def get_all_posts():
    try:
        page = int(request.args.get("page", 1))
        limit = int(request.args.get("limit", 10))
        if page < 1 or limit < 1:
            return jsonify({"success": False, "error": "Invalid page or limit value"}), 400

        skip = (page - 1) * limit
        total_count = mongo.db.user_posts.count_documents({})
        posts_cursor = mongo.db.user_posts.find({}).skip(skip).limit(limit)
        posts_list = list(posts_cursor)

        for post in posts_list:
            post["_id"] = str(post["_id"])
            post["date_post_created"] = post["date_post_created"].isoformat()
            post["date_post_modified"] = post["date_post_modified"].isoformat()

        total_pages = (total_count // limit) + (1 if total_count % limit else 0)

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

# ✅ POST: Create New Post (text + optional images)
@post_bp.route("/create", methods=["POST"])
@jwt_required()
def create_post():
    try:
        user_id = get_jwt_identity()
        post_text = request.form.get("post", "").strip()
        if not post_text and not request.files:
            return jsonify({"error": "Post content or image required!"}), 400
        
         # ✅ Trying to get user profile redis first
        user_profile = get_user_profile(user_id)
        if not user_profile:
            user_profile = cache_user_data(user_id)
        if not user_profile:
            return jsonify({"error": "User not found!"}), 404

        username = user_profile.get("username")
        avatar = user_profile.get("avatar")

        image_urls = []

        # ✅ Handle images (multiple)
        for file in request.files.getlist("images"):
            if file and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                unique_name = f"{ObjectId()}_{filename}"
                file_path = os.path.join(UPLOAD_FOLDER, unique_name)
                file.save(file_path)

                image_url = url_for('static', filename=f"uploads/{unique_name}", _external=True)
                image_urls.append(image_url)
            else:
                logging.warning(f"⚠️ Skipped invalid file: {file.filename}")

        post_data = {
            "user_id": user_id,
            "username": username,
            "avatar": avatar,
            "post": post_text,
            "images": image_urls,
            "post_id": str(ObjectId()),
            "date_post_created": datetime.utcnow(),
            "date_post_modified": datetime.utcnow(),
        }

        result = mongo.db.user_posts.insert_one(post_data)
        if not result.inserted_id:
            return jsonify({"error": "Failed to save post!"}), 500

        logging.info(f"✅ Post created: {post_data['post_id']}")
        return jsonify({"message": "Post created successfully!", "post": post_data}), 201

    except Exception as e:
        logging.error(f"❌ Error creating post: {e}")
        return jsonify({"error": "Internal Server Error", "details": str(e)}), 500
