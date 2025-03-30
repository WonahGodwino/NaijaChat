require("dotenv").config({ path: "../backend/.env" });
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");

// ✅ Load environment variables securely
const PORT = process.env.PORT || 5001;
const MONGO_URI = process.env.MONGO_URI;
const CORS_ORIGIN = process.env.CORS_ALLOWED_ORIGINS;

if (!MONGO_URI) throw new Error("❌ Missing MONGO_URI in .env file!");

// ✅ Initialize Express App
const app = express();
const server = http.createServer(app);
app.use(express.json());  // ✅ Enable JSON body parsing

// ✅ Enable CORS
app.use(cors({ origin: CORS_ORIGIN, credentials: true }));

// ✅ Connect to MongoDB
mongoose
    .connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log("✅ Connected to MongoDB"))
    .catch((err) => {
        console.error("❌ MongoDB Connection Error:", err);
        process.exit(1); // Stop the server if MongoDB fails
    });

// ✅ Define Post Schema & Model
const postSchema = new mongoose.Schema({
    user_id: String,
    post: String,
    post_id: String,
    date_post_created: { type: Date, default: Date.now },
    date_post_modified: { type: Date, default: Date.now },
});
const Post = mongoose.model("Post", postSchema);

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

    socket.on("create_post", async (postData) => {
        console.log("📩 New post received:", postData);

        // ✅ Save post to MongoDB
        const newPost = new Post(postData);
        await newPost.save();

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
