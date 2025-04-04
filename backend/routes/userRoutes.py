from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from pymongo import MongoClient
import os

user_bp = Blueprint("user_bp", __name__)

# ✅ Connect to MongoDB
mongo_uri = os.getenv("MONGO_URI")
client = MongoClient(mongo_uri)
db = client["scanapp"]
users_collection = db["users"]

# ✅ Default Avatar URL
DEFAULT_AVATAR_URL = "https://www.example.com/default-avatar.png"

@user_bp.route("/<user_id>", methods=["GET"])
@jwt_required()
def get_user(user_id):
    user = users_collection.find_one({"_id": user_id}, {"_id": 1, "name": 1, "avatar": 1})

    if not user:
        return jsonify({"error": "User not found"}), 404

    # ✅ Assign Default Avatar if None Exists
    user["avatar"] = user.get("avatar", DEFAULT_AVATAR_URL)

    return jsonify(user), 200
