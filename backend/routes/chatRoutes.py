from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from flask_socketio import emit, join_room, leave_room
from instance.database import mongo

chat_bp = Blueprint("chat", __name__)

# ✅ Send a Chat Message
@chat_bp.route("/send", methods=["POST"])
@jwt_required()
def send_message():
    data = request.json
    user_id = get_jwt_identity()
    message_text = data.get("message")
    community_id = data.get("community_id")

    if not message_text or not community_id:
        return jsonify({"error": "Message and community_id are required"}), 400

    # Store message in MongoDB
    mongo.db.messages.insert_one({
        "user_id": user_id,
        "message": message_text,
        "community_id": community_id
    })

    # Broadcast the message to the community
    emit("receive_message", {"user_id": user_id, "message": message_text}, room=community_id, broadcast=True)

    return jsonify({"message": "Message sent successfully"}), 201

# ✅ Join a Community Chat Room
@chat_bp.route("/join", methods=["POST"])
@jwt_required()
def join_community():
    data = request.json
    user_id = get_jwt_identity()
    community_id = data.get("community_id")

    if not community_id:
        return jsonify({"error": "Community ID is required"}), 400

    join_room(community_id)  # Join the chat room
    return jsonify({"message": f"User {user_id} joined community {community_id}"}), 200

# ✅ Leave a Community Chat Room
@chat_bp.route("/leave", methods=["POST"])
@jwt_required()
def leave_community():
    data = request.json
    user_id = get_jwt_identity()
    community_id = data.get("community_id")

    if not community_id:
        return jsonify({"error": "Community ID is required"}), 400

    leave_room(community_id)  # Leave the chat room
    return jsonify({"message": f"User {user_id} left community {community_id}"}), 200
