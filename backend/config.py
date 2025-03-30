from flask import Flask, jsonify
from flask_cors import CORS
from config import Config

app = Flask(__name__)
app.config.from_object(Config)

# ✅ Enable CORS
CORS(app, origins=Config.CORS_ALLOWED_ORIGINS)

# ✅ Provide Config API for React (Frontend)
@app.route("/api/config", methods=["GET"])
def get_config():
    return jsonify({
        "API_BASE_URL": Config.API_BASE_URL,
        "SOCKET_SERVER_URL": Config.SOCKET_SERVER_URL
    })

if __name__ == "__main__":
    app.run(port=5000, debug=True)
