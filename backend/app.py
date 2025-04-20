import os
import logging
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
from pymongo import MongoClient
from flask_socketio import SocketIO
from pymongo import DESCENDING
from instance.database import mongo, postgres_conn

#from instance.database import mongo
#from commands.migrate_posts import migrate_user_posts  # 👈 Import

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
app.config["MONGO_URI"] = os.getenv("MONGO_URI")
mongo.init_app(app)

# ✅ Configure JWT
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")
jwt = JWTManager(app)

# ✅ Enable CORS (Handles multiple allowed origins)
allowed_origins = os.getenv("CORS_ALLOWED_ORIGINS", "").split(",")
CORS(app, origins=allowed_origins, supports_credentials=True)

# ✅ Initialize WebSocket (Socket.IO)
socketio = SocketIO(app, cors_allowed_origins=allowed_origins)

# ✅ Connect to MongoDB
mongo_uri = os.getenv("MONGO_URI")
client = MongoClient(mongo_uri)
db = client["scanapp"]  
user_posts_collection = db["user_posts"]
community_collection = db["communities"]  # ✅ Ensure collection is correctly referenced

# ✅ Register Blueprints (APIs)
from routes.authRoutes import auth_bp
from routes.commentRoutes import comment_bp
from routes.userRoutes import user_bp
from routes.postRoutes import post_bp
from routes.communityRoutes import community_bp  
from routes.interestRoutes import interest_bp  # Import the blueprint




app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(comment_bp, url_prefix="/api/comments")
app.register_blueprint(user_bp, url_prefix="/api/users")
app.register_blueprint(post_bp, url_prefix="/api/posts")
app.register_blueprint(community_bp, url_prefix="/api/communities")  
app.register_blueprint(interest_bp, url_prefix="/api/interests")



@app.route("/api/config", methods=["GET"])
def get_config():
    return jsonify({
        "API_BASE_URL": "http://localhost:5000",
        "SOCKET_SERVER_URL": "http://localhost:5001"
    })
"""
# ✅ API Endpoint to Fetch Posts

#@app.route("/api/posts", methods=["GET"])
def fetch_posts():
    try:
        posts_cursor = user_posts_collection.find({}, {"_id": 0})  # Exclude MongoDB _id
        posts = list(posts_cursor)
        return jsonify({"success": True, "posts": posts}), 200
    except Exception as e:
        logging.error(f"❌ Error fetching posts: {e}")
        return jsonify({"success": False, "error": "Failed to fetch posts"}), 500
"""

# ✅ Fetch all communities API
@app.route("/api/communities", methods=["GET"])
def get_communities():
    try:
        communities = list(community_collection.find({}, {"_id": 1, "name": 1, "interest": 1, "members": 1}))
        for community in communities:
            community["_id"] = str(community["_id"])  # Convert ObjectId to string

        return jsonify({"success": True, "communities": communities}), 200
    except Exception as e:
        logging.error(f"❌ Error fetching communities: {e}")
        return jsonify({"success": False, "error": "Failed to fetch communities"}), 500

# ✅ Default Route
@app.route("/")
def home():
    return jsonify({"message": "Welcome to Scan Chat App API"}), 200

# ✅ WebSocket (Socket.IO) Events
@socketio.on("connect")
def handle_connect():
    logging.info("✅ A user connected to WebSocket")

@socketio.on("community_created")
def handle_community_created(data):
    logging.info(f"🏡 New Community Created: {data}")
    socketio.emit("community_created", data, broadcast=True)

# ✅ Start Flask App
if __name__ == "__main__":
    socketio.run(app, debug=True, host="0.0.0.0", port=5000)
