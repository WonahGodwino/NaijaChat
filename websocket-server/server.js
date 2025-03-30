require("dotenv").config({ path: "../backend/.env" }); // Adjusted for correct location
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");

// ✅ Load environment variables safely
const PORT = process.env.PORT;
const MONGO_URI = process.env.MONGO_URI;
const CORS_ORIGIN = process.env.CORS_ALLOWED_ORIGINS;
const JWT_SECRET_KEY = process.env.JWT_SECRET_KEY;

if (!MONGO_URI) throw new Error("❌ Missing MONGO_URI in .env file!");
if (!CORS_ORIGIN) throw new Error("❌ Missing CORS_ALLOWED_ORIGINS in .env file!");
if (!PORT) throw new Error("❌ Missing PORT in .env file!");
if (!JWT_SECRET_KEY) console.warn("⚠️ Warning: JWT_SECRET_KEY is missing!");

// ✅ Initialize Express App
const app = express();
const server = http.createServer(app);

// ✅ Enable CORS (Frontend URL from .env)
app.use(cors({ origin: CORS_ORIGIN, credentials: true }));

// ✅ Connect to MongoDB
mongoose
    .connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log("✅ Connected to MongoDB"))
    .catch((err) => {
        console.error("❌ MongoDB Connection Error:", err);
        process.exit(1); // Stop the server if MongoDB fails
    });

// ✅ Initialize WebSocket Server
const io = new Server(server, {
    cors: {
        origin: CORS_ORIGIN,
        methods: ["GET", "POST"],
    },
});

// ✅ WebSocket Connection Handling
io.on("connection", (socket) => {
    console.log("✅ Client connected:", socket.id);

    socket.on("create_post", (postData) => {
        console.log("📩 New post received:", postData);

        // ✅ Broadcast the new post to all connected clients
        io.emit("new_post", postData);
    });

    socket.on("disconnect", () => {
        console.log("❌ Client disconnected");
    });
});

// ✅ Start Server
server.listen(PORT, () => {
    console.log(`🚀 WebSocket server running on http://localhost:${PORT}`);
});
