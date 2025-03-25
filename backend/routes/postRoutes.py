from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from flask_cors import cross_origin
from instance.database import mongo
from instance.socketio import socketio  # ✅ Import from new socketio file
from datetime import datetime
from bson import ObjectId

post_bp = Blueprint("posts", __name__)

@post_bp.route("/create", methods=["POST"])
@cross_origin(supports_credentials=True)  # ✅ Fix CORS
@jwt_required()
def create_post():
    """ API to create a post """
    try:
        user_id = get_jwt_identity()
        if not user_id:
            return jsonify({"error": "Unauthorized access!"}), 401

        data = request.get_json()
        post_text = data.get("post")
        if not post_text:
            return jsonify({"error": "Post content is required!"}), 400

        post_data = {
            "user_id": user_id,
            "post": post_text,
            "post_id": str(ObjectId()),
            "date_post_created": datetime.utcnow(),
            "date_post_modified": datetime.utcnow(),
        }

        # ✅ Save post to MongoDB
        mongo.db.user_posts.insert_one(post_data)

        # ✅ Emit real-time update using SocketIO
        socketio.emit("new_post", post_data, broadcast=True)
        print(f"📢 Emitting new post: {post_data}")

        return jsonify({"message": "Post created successfully!", "post": post_data}), 201

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500

@post_bp.route("/", methods=["GET"])
@cross_origin(supports_credentials=True)  # ✅ Fix CORS
def get_posts():
    """ API to retrieve posts """
    try:
        posts = list(mongo.db.user_posts.find().sort("date_post_created", -1))

        if not posts:
            return jsonify({"message": "No posts available", "posts": []}), 200

        formatted_posts = [
            {
                "user_id": post["user_id"],
                "post": post["post"],
                "post_id": post["post_id"],
                "date_post_created": post["date_post_created"].isoformat(),
                "date_post_modified": post["date_post_modified"].isoformat(),
            }
            for post in posts
        ]

        return jsonify({"message": "Posts retrieved successfully!", "posts": formatted_posts}), 200

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500
