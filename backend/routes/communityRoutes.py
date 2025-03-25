from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from instance.database import mongo

community_bp = Blueprint("community", __name__)

@community_bp.route("/list", methods=["GET"])
def list_communities():
    communities = list(mongo.db.communities.find({}, {"_id": 1, "name": 1}))
    return jsonify(communities), 200

@community_bp.route("/create", methods=["POST"])
@jwt_required()
def create_community():
    data = request.json
    community_name = data.get("name")

    if not community_name:
        return jsonify({"error": "Community name is required"}), 400

    community_id = mongo.db.communities.insert_one({"name": community_name, "members": []}).inserted_id
    return jsonify({"_id": str(community_id), "name": community_name}), 201

@community_bp.route("/join", methods=["POST"])
@jwt_required()
def join_community():
    data = request.json
    user_id = get_jwt_identity()
    community_id = data.get("communityId")

    mongo.db.communities.update_one({"_id": community_id}, {"$addToSet": {"members": user_id}})
    return jsonify({"message": "Joined community"}), 200

@community_bp.route("/leave", methods=["POST"])
@jwt_required()
def leave_community():
    data = request.json
    user_id = get_jwt_identity()
    community_id = data.get("communityId")

    mongo.db.communities.update_one({"_id": community_id}, {"$pull": {"members": user_id}})
    return jsonify({"message": "Left community"}), 200
