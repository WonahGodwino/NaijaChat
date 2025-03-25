import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from instance.database import mongo
from instance.socketio import socketio  # ✅ Import shared SocketIO instance
from routes.communityRoutes import community_bp
from routes.chatRoutes import chat_bp
from routes.authRoutes import auth_bp
from routes.postRoutes import post_bp
from dotenv import load_dotenv
import eventlet  

# ✅ Load environment variables
load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
FLASK_ENV = os.getenv("FLASK_ENV", "development")

if not MONGO_URI or not JWT_SECRET_KEY:
    raise ValueError("❌ MONGO_URI and JWT_SECRET_KEY must be set in the environment variables.")

app = Flask(__name__)

# ✅ Secure MongoDB Connection
app.config["MONGO_URI"] = MONGO_URI
app.config["JWT_SECRET_KEY"] = JWT_SECRET_KEY

# ✅ Enforce HTTPS in production
if FLASK_ENV == "production":
    app.config["PREFERRED_URL_SCHEME"] = "https"

# ✅ Allow CORS for frontend communication
CORS_ALLOWED_ORIGINS = os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:3000").split(",")
CORS(app, supports_credentials=True, origins=CORS_ALLOWED_ORIGINS)

# ✅ Initialize Extensions Securely
mongo.init_app(app)
jwt = JWTManager(app)

# ✅ Initialize SocketIO with proper async handling
eventlet.monkey_patch()  # Required for WebSockets
socketio.init_app(app, cors_allowed_origins="*", async_mode="eventlet", logger=True, engineio_logger=True)

# ✅ Debug CORS values
print(f"🔍 CORS_ALLOWED_ORIGINS: {CORS_ALLOWED_ORIGINS}")

# ✅ Register API Routes
app.register_blueprint(community_bp, url_prefix="/api/communities")
app.register_blueprint(chat_bp, url_prefix="/api/chat")
app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(post_bp, url_prefix="/api/posts")

@app.route("/")
def home():
    return jsonify({"message": "🚀 Secure Chat API is running!"})

# ✅ WebSocket event handlers
@socketio.on("connect")
def handle_connect():
    print("✅ Client connected via WebSocket")

@socketio.on("disconnect")
def handle_disconnect():
    print("❌ Client disconnected, attempting to reconnect...")


if __name__ == "__main__":
    socketio.run(app, debug=(FLASK_ENV == "development"), host="0.0.0.0", port=5000)
