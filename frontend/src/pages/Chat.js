import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";

const SOCKET_SERVER_URL = "http://localhost:5000";

const Chat = () => {
    const navigate = useNavigate();
    const [post, setPost] = useState("");
    const [posts, setPosts] = useState([]);
    const socket = io(SOCKET_SERVER_URL, {
        transports: ["websocket"],
        withCredentials: true
    });

    // ✅ Establish WebSocket connection
    useEffect(() => {
        socket.on("connect", () => {
            console.log("✅ Connected to WebSocket server");
        });

        socket.on("disconnect", (reason) => {
            console.error("❌ Disconnected from WebSocket:", reason);
        });

        socket.on("new_post", (newPost) => {
            console.log("📩 Received new post:", newPost);
            setPosts((prevPosts) => [...prevPosts, newPost]);
        });

        return () => {
            console.log("🔻 Closing WebSocket connection");
            socket.off("new_post");
            socket.disconnect();
        };
    }, []);

    // ✅ Fetch posts from backend
    useEffect(() => {
        const fetchPosts = async () => {
            try {
                const response = await fetch("http://localhost:5000/api/posts", { credentials: "include" });
                if (!response.ok) throw new Error("Failed to fetch posts");
                const data = await response.json();
                if (data.posts) setPosts(data.posts);
            } catch (error) {
                console.error("❌ Error fetching posts:", error);
            }
        };
        fetchPosts();
    }, []);

    // ✅ Send a new post via WebSocket
    const handlePost = () => {
        if (post.trim() === "" || !socket) return;
        
        socket.emit("create_post", { post });
        setPost("");  // Clear input field
    };

    return (
        <div>
            <h2>What is on your mind?</h2>
            <input type="text" value={post} onChange={(e) => setPost(e.target.value)} />
            <button onClick={handlePost}>Post</button>
            <div>
                {posts.length ? posts.map((post, index) => (
                    <div key={index}>{post.post}</div>
                )) : <p>No posts yet.</p>}
            </div>
        </div>
    );
};

export default Chat;
