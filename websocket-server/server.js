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

// ✅ Define Online Users Schema & Model
const onlineUserSchema = new mongoose.Schema({
    user_id: { type: String, unique: true },
    name: String,
    avatar: String,
    socketId: String,
});
const OnlineUser = mongoose.model("OnlineUser", onlineUserSchema);

// ✅ Initialize WebSocket Server
const io = new Server(server, {
    cors: {
        origin: CORS_ORIGIN,
        methods: ["GET", "POST"],
    },
});

// ✅ WebSocket Connection Handling
io.on("connection", (socket) => {
    console.log(`✅ Client connected: ${socket.id}`);

    // ✅ Handle User Going Online
    socket.on("user_online", async (userData) => {
        console.log("🟢 User Online:", userData);

        const { user_id, name, avatar } = userData;

        if (!user_id || !name || !avatar) {
            console.error("❌ Invalid user data received:", userData);
            return;
        }

        try {
            await OnlineUser.findOneAndUpdate(
                { user_id },
                { name, avatar, socketId: socket.id },
                { upsert: true, new: true }
            );

            const onlineUsers = await OnlineUser.find({});
            io.emit("online_users", onlineUsers);
        } catch (error) {
            console.error("❌ Error updating online users:", error);
        }
    });

    // ✅ Handle New Post Creation
    socket.on("create_post", async (postData) => {
        console.log("📩 New post received:", postData);

        // ✅ Save post to MongoDB
        const newPost = new Post(postData);
        await newPost.save();

        // ✅ Broadcast the new post to all connected clients
        io.emit("new_post", postData);
    });

    // ✅ Handle User Disconnect
    socket.on("disconnect", async () => {
        console.log(`❌ Client disconnected: ${socket.id}`);

        try {
            await OnlineUser.findOneAndDelete({ socketId: socket.id });

            // ✅ Broadcast the updated online users list
            const onlineUsers = await OnlineUser.find({});
            io.emit("online_users", onlineUsers);
        } catch (error) {
            console.error("❌ Error removing user:", error);
        }
    });
});

// ✅ Start Server
server.listen(PORT, () => {
    console.log(`🚀 WebSocket server running on http://localhost:${PORT}`);
});
