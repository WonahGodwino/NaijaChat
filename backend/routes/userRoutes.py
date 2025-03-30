from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from flask_cors import cross_origin
from instance.database import mongo
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
from bson import ObjectId

user_bp = Blueprint("users", __name__)

@user_bp.route("/register", methods=["POST"])
@cross_origin(supports_credentials=True)
def register_user():
    """API to register a new user"""
    try:
        data = request.get_json()
        username = data.get("username")
        email = data.get("email")
        password = data.get("password")

        if not username or not email or not password:
            return jsonify({"error": "All fields are required!"}), 400

        # Check if email already exists
        if mongo.db.users.find_one({"email": email}):
            return jsonify({"error": "Email already in use!"}), 400

        # Hash password before saving
        hashed_password = generate_password_hash(password)

        user_data = {
            "user_id": str(ObjectId()),
            "username": username,
            "email": email,
            "password": hashed_password,
            "date_registered": datetime.utcnow()
        }

        # Save user to MongoDB
        mongo.db.users.insert_one(user_data)

        return jsonify({"message": "User registered successfully!"}), 201

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500


@user_bp.route("/login", methods=["POST"])
@cross_origin(supports_credentials=True)
def login_user():
    """API for user login"""
    try:
        data = request.get_json()
        email = data.get("email")
        password = data.get("password")

        if not email or not password:
            return jsonify({"error": "Email and password are required!"}), 400

        # Check if user exists
        user = mongo.db.users.find_one({"email": email})

        if not user or not check_password_hash(user["password"], password):
            return jsonify({"error": "Invalid email or password!"}), 401

        # Generate JWT token
        access_token = create_access_token(
            identity=user["user_id"], expires_delta=timedelta(minutes=15)
        )

        return jsonify({"message": "Login successful!", "access_token": access_token}), 200

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500


@user_bp.route("/profile", methods=["GET"])
@cross_origin(supports_credentials=True)
@jwt_required()
def get_user_profile():
    """API to get the profile of the logged-in user"""
    try:
        user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"user_id": user_id}, {"password": 0})  # Exclude password

        if not user:
            return jsonify({"error": "User not found!"}), 404

        user["_id"] = str(user["_id"])  # Convert ObjectId to string
        user["date_registered"] = user["date_registered"].isoformat()  # Format date

        return jsonify({"user": user}), 200

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500


@user_bp.route("/delete", methods=["DELETE"])
@cross_origin(supports_credentials=True)
@jwt_required()
def delete_user():
    """API to delete a user account"""
    try:
        user_id = get_jwt_identity()
        mongo.db.users.delete_one({"user_id": user_id})

        return jsonify({"message": "User account deleted successfully!"}), 200

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({"error": "Internal Server Error"}), 500
