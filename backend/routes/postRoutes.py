import logging
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from instance.database import mongo
from datetime import datetime
from bson import ObjectId

post_bp = Blueprint("posts", __name__)

# ✅ Setup logging
logging.basicConfig(level=logging.DEBUG)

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

        post_data = {
            "user_id": user_id,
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

        return jsonify({"message": "Post created successfully!", "post": post_data, "debug": "Post saved"}), 201

    except Exception as e:
        logging.error(f"❌ Error creating post: {e}")
        return jsonify({"error": "Internal Server Error", "details": str(e), "debug": "Post save failed"}), 500
