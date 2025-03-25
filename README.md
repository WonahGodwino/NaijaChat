# ScanChatApp
How to setup the Development Environment
Run: python -m venv myenv #To create Python Virtual Environment
     myenv\Scripts\activate  #To activate the vitual enironment.
     run App with python -m app.py
     npm start # to start the frontend
     To run through Docker
           docker-compose up --build
npx kill-port 3000
npx kill-port 5000
curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email": "atamswgo@gmail.com", "password": "atams"}'
