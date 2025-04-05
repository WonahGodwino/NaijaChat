from flask import Flask, jsonify, request, make_response
import jwt
import datetime

app = Flask(__name__)

@app.route('/login', methods=['POST'])
def login():
    # Validate credentials and generate JWT token
    user = {"id": 1, "username": "user1"}
    token = jwt.encode({'user': user, 'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=1)}, 'your_secret_key', algorithm='HS256')

    # Create response and set the token in an HttpOnly cookie
    response = make_response(jsonify(message="Login successful!"))
    response.set_cookie("token", token, httponly=True, max_age=datetime.timedelta(hours=1), secure=True)

    return response

if __name__ == '__main__':
    app.run(debug=True)
