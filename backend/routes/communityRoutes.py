from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson import ObjectId
from datetime import datetime
from instance.database import mongo

community_bp = Blueprint("community", __name__)

# ✅ API to Fetch All Communities
@community_bp.route("/list", methods=["GET"])
def list_communities():
    communities = list(mongo.db.communities.find({}, {"_id": 1, "name": 1, "interest": 1, "members": 1}))
    
    for community in communities:
        community["_id"] = str(community["_id"])  # Convert ObjectId to string
    
    return jsonify({"success": True, "communities": communities}), 200

# ✅ API to Create a Community
@community_bp.route("/create", methods=["POST"])
@jwt_required()
def create_community():
    data = request.json
    community_name = data.get("name")
    interest = data.get("interest")
    user_id = get_jwt_identity()  

    if not community_name or not interest:
        return jsonify({"error": "Community name and interest are required"}), 400

    # ✅ Ensure the creator is assigned the "Moderator" role
    community_data = {
        "name": community_name,
        "interest": interest,
        "members": [
            {
                "user_id": user_id,
                "role": "Moderator",
                "joined_at": datetime.utcnow()
            }
        ],
        "created_at": datetime.utcnow()
    }

    # ✅ Insert into MongoDB
    community_id = mongo.db.communities.insert_one(community_data).inserted_id

    return jsonify({
        "_id": str(community_id),
        "name": community_name,
        "interest": interest,
        "members": community_data["members"],
        "created_at": community_data["created_at"]
    }), 201

# ✅ API to Join a Community
@community_bp.route("/join", methods=["POST"])
@jwt_required()
def join_community():
    data = request.json
    user_id = get_jwt_identity()
    community_id = data.get("communityId")

    if not community_id:
        return jsonify({"error": "Community ID is required"}), 400

    community = mongo.db.communities.find_one({"_id": ObjectId(community_id)})

    if not community:
        return jsonify({"error": "Community not found"}), 404

    # ✅ Add user as a member if not already joined
    mongo.db.communities.update_one(
        {"_id": ObjectId(community_id)},
        {"$addToSet": {"members": {"user_id": user_id, "role": "Member", "joined_at": datetime.utcnow()}}}
    )

    return jsonify({"message": "Successfully joined the community"}), 200

# ✅ API to Leave a Community
@community_bp.route("/leave", methods=["POST"])
@jwt_required()
def leave_community():
    data = request.json
    user_id = get_jwt_identity()
    community_id = data.get("communityId")

    if not community_id:
        return jsonify({"error": "Community ID is required"}), 400

    community = mongo.db.communities.find_one({"_id": ObjectId(community_id)})

    if not community:
        return jsonify({"error": "Community not found"}), 404

    # ✅ Remove user from the members list
    mongo.db.communities.update_one(
        {"_id": ObjectId(community_id)},
        {"$pull": {"members": {"user_id": user_id}}}
    )

    return jsonify({"message": "Successfully left the community"}), 200
