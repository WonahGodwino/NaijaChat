from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from flask_cors import cross_origin
from instance.database import mongo
from datetime import datetime
from bson import ObjectId

comment_bp = Blueprint("comments", __name__)

@comment_bp.route("/create", methods=["POST"])
@cross_origin(supports_credentials=True)
@jwt_required()
def create_comment():
    """API to create a comment on a post"""
    try:
        user_id = get_jwt_identity()
        if not user_id:
            return jsonify({"error": "Unauthorized access!"}), 401

        data = request.get_json()
        post_id = data.get("post_id")
        comment_text = data.get("comment")

        if not post_id or not comment_text:
            return jsonify({"error": "Post ID and comment content are required!"}), 400

        comment_data = {
            "comment_id": str(ObjectId()),
            "user_post_id": post_id,
            "commented_by": user_id,
            "comment": comment_text,
            "date_commented": datetime.utcnow(),
        }

        # ✅ Save comment to MongoDB
        mongo.db.comments.insert_one(comment_data)

        return jsonify({"message": "Comment added successfully!", "comment": comment_data}), 201

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500


@comment_bp.route("/post/<post_id>", methods=["GET"])
@cross_origin(supports_credentials=True)
def get_comments(post_id):
    """API to fetch all comments for a specific post"""
    try:
        comments = list(mongo.db.comments.find({"user_post_id": post_id}))
        
        for comment in comments:
            comment["_id"] = str(comment["_id"])  # Convert ObjectId to string
            comment["date_commented"] = comment["date_commented"].isoformat()  # Format date

        return jsonify({"comments": comments}), 200

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500


@comment_bp.route("/delete/<comment_id>", methods=["DELETE"])
@cross_origin(supports_credentials=True)
@jwt_required()
def delete_comment(comment_id):
    """API to delete a comment (Only the user who commented can delete)"""
    try:
        user_id = get_jwt_identity()
        comment = mongo.db.comments.find_one({"comment_id": comment_id})

        if not comment:
            return jsonify({"error": "Comment not found!"}), 404

        if comment["commented_by"] != user_id:
            return jsonify({"error": "Unauthorized! You can only delete your own comment."}), 403

        mongo.db.comments.delete_one({"comment_id": comment_id})

        return jsonify({"message": "Comment deleted successfully!"}), 200

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500


@comment_bp.route("/edit/<comment_id>", methods=["PUT"])
@cross_origin(supports_credentials=True)
@jwt_required()
def edit_comment(comment_id):
    """API to edit a comment (Only the user who commented can edit)"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        new_comment_text = data.get("comment")

        if not new_comment_text:
            return jsonify({"error": "New comment content is required!"}), 400

        comment = mongo.db.comments.find_one({"comment_id": comment_id})

        if not comment:
            return jsonify({"error": "Comment not found!"}), 404

        if comment["commented_by"] != user_id:
            return jsonify({"error": "Unauthorized! You can only edit your own comment."}), 403

        mongo.db.comments.update_one(
            {"comment_id": comment_id},
            {"$set": {"comment": new_comment_text, "date_commented": datetime.utcnow()}}
        )

        return jsonify({"message": "Comment updated successfully!"}), 200

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500
