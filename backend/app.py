import os
import logging
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
from pymongo import MongoClient

# ✅ Load environment variables
env_path = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(env_path)

# ✅ Initialize Logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

# ✅ Enforce Required Environment Variables
required_env_vars = ["MONGO_URI", "JWT_SECRET_KEY", "CORS_ALLOWED_ORIGINS"]
missing_vars = [var for var in required_env_vars if not os.getenv(var)]

if missing_vars:
    for var in missing_vars:
        logging.error(f"❌ Missing {var} in environment variables!")
    raise RuntimeError("❌ Critical environment variables are missing. Check your .env file!")

# ✅ Initialize Flask App
app = Flask(__name__)

# ✅ Configure JWT
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")
jwt = JWTManager(app)

# ✅ Enable CORS (Handles multiple allowed origins)
allowed_origins = os.getenv("CORS_ALLOWED_ORIGINS", "").split(",")
CORS(app, origins=allowed_origins, supports_credentials=True)

# ✅ Connect to MongoDB
mongo_uri = os.getenv("MONGO_URI")
client = MongoClient(mongo_uri)
db = client["scanapp"]  # ✅ Ensure this matches your database name
user_posts_collection = db["user_posts"]  # ✅ Collection storing user posts

# ✅ Register Blueprints (APIs)
from routes.authRoutes import auth_bp
from routes.commentRoutes import comment_bp
from routes.userRoutes import user_bp
from routes.postRoutes import post_bp

app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(comment_bp, url_prefix="/api/comments")
app.register_blueprint(user_bp, url_prefix="/api/users")
app.register_blueprint(post_bp, url_prefix="/api/posts")

# ✅ API Endpoint to Fetch Posts
@app.route("/api/posts", methods=["GET"])
def fetch_posts():
    try:
        posts_cursor = user_posts_collection.find({}, {"_id": 0})  # Exclude MongoDB _id
        posts = list(posts_cursor)
        return jsonify({"success": True, "posts": posts}), 200
    except Exception as e:
        logging.error(f"❌ Error fetching posts: {e}")
        return jsonify({"success": False, "error": "Failed to fetch posts"}), 500

# ✅ Default Route
@app.route("/")
def home():
    return jsonify({"message": "Welcome to Scan Chat App API"}), 200

# ✅ API Configuration Endpoint
@app.route("/api/config", methods=["GET"])
def get_config():
    return jsonify({
        "API_BASE_URL": os.getenv("API_BASE_URL", "http://localhost:5000"),
        "SOCKET_SERVER_URL": os.getenv("SOCKET_SERVER_URL", "http://localhost:5001")
    }), 200

# ✅ Start Flask App
if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
