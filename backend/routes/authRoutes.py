from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    jwt_required, get_jwt_identity, create_access_token, create_refresh_token, 
    get_jwt, get_jti
)
from instance.database import mongo
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta

auth_bp = Blueprint("auth", __name__)

# ✅ User Registration API
@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.json
    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    # Check if user already exists
    existing_user = mongo.db.users.find_one({"username": username})
    if existing_user:
        return jsonify({"error": "User already exists"}), 400

    # Hash password and store user
    hashed_password = generate_password_hash(password)
    mongo.db.users.insert_one({"username": username, "password": hashed_password, "role": "user"})

    return jsonify({"message": "User registered successfully"}), 201

# ✅ User Login API (Generates Access & Refresh Tokens)
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.json
    username = data.get("username")
    password = data.get("password")

    user = mongo.db.users.find_one({"username": username})
    if not user or not check_password_hash(user["password"], password):
        return jsonify({"error": "Invalid username or password"}), 401

    user_id = str(user["_id"])
    user_role = user.get("role", "user")  # Default to 'user' if no role exists

    access_token = create_access_token(identity={"user_id": user_id, "role": user_role})
    refresh_token = create_refresh_token(identity={"user_id": user_id, "role": user_role})

    return jsonify({
        "access_token": access_token,
        "refresh_token": refresh_token
    }), 200

# ✅ Logout API (Blacklist Refresh Token & Cleanup Old Tokens)
@auth_bp.route("/logout", methods=["POST"])
@jwt_required(refresh=True)
def logout():
    jti = get_jti(get_jwt()["jti"])  # Get token ID
    mongo.db.blacklisted_tokens.insert_one({
        "token": jti,
        "blacklisted_at": datetime.utcnow()
    })

    # ✅ Automatic Cleanup: Remove tokens older than 30 days
    cleanup_expired_blacklisted_tokens()

    return jsonify({"message": "Logged out successfully"}), 200

# ✅ Refresh Token API (Checks Blacklist Before Issuing New Token)
@auth_bp.route("/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():
    jti = get_jti(get_jwt()["jti"])  # Get token ID
    blacklisted_token = mongo.db.blacklisted_tokens.find_one({"token": jti})

    if blacklisted_token:
        return jsonify({"error": "Refresh token has been revoked. Please log in again."}), 401

    user_data = get_jwt_identity()
    new_access_token = create_access_token(identity=user_data)

    return jsonify({"access_token": new_access_token}), 200

# ✅ Admin API: View Blacklisted Tokens (Admins Only)
@auth_bp.route("/admin/revoked-tokens", methods=["GET"])
@jwt_required()
def view_blacklisted_tokens():
    current_user = get_jwt_identity()

    # ✅ Ensure the user is an admin
    if current_user["role"] != "admin":
        return jsonify({"error": "Unauthorized access"}), 403

    blacklisted_tokens = list(mongo.db.blacklisted_tokens.find({}, {"_id": 0, "token": 1, "blacklisted_at": 1}))
    
    return jsonify({"blacklisted_tokens": blacklisted_tokens}), 200

# ✅ Helper Function: Cleanup Blacklisted Tokens Older Than 30 Days
def cleanup_expired_blacklisted_tokens():
    expiry_date = datetime.utcnow() - timedelta(days=30)
    mongo.db.blacklisted_tokens.delete_many({"blacklisted_at": {"$lt": expiry_date}})
