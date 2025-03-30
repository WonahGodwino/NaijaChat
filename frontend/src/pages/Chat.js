import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import axios from "axios";

const Chat = () => {
    const [socket, setSocket] = useState(null);
    const [post, setPost] = useState("");
    const [posts, setPosts] = useState([]);
    const [config, setConfig] = useState({ API_BASE_URL: "", SOCKET_SERVER_URL: "" });

    // ✅ Fetch Backend Config Securely
    useEffect(() => {
        const fetchConfig = async () => {
            try {
                console.log("📡 Fetching config from backend...");
                const response = await axios.get("http://localhost:5000/api/config");
                console.log("✅ Config Loaded:", response.data);
                setConfig(response.data);
            } catch (error) {
                console.error("❌ Failed to fetch config:", error.message);
            }
        };

        fetchConfig();
    }, []);

    // ✅ Establish WebSocket Connection
    useEffect(() => {
        if (!config.SOCKET_SERVER_URL) return;

        console.log("🔌 Connecting to WebSocket...");
        const newSocket = io(config.SOCKET_SERVER_URL, {
            reconnectionAttempts: 5, // Retry connection 5 times if it fails
            reconnectionDelay: 2000, // Wait 2 seconds before retrying
        });

        setSocket(newSocket);

        newSocket.on("connect", () => {
            console.log("✅ WebSocket Connected:", newSocket.id);
        });

        newSocket.on("new_post", (newPost) => {
            console.log("📩 New Post Received via WebSocket:", newPost);
            setPosts((prevPosts) => [newPost, ...prevPosts]);
        });

        newSocket.on("disconnect", () => {
            console.warn("❌ WebSocket Disconnected");
        });

        return () => {
            console.log("🔌 Disconnecting WebSocket...");
            newSocket.disconnect();
        };
    }, [config.SOCKET_SERVER_URL]);

    // ✅ Fetch Posts from API
    useEffect(() => {
        if (!config.API_BASE_URL) return;

        const fetchPosts = async () => {
            const url = `${config.API_BASE_URL}/api/posts`;
            console.log("📡 Fetching posts from:", url);

            try {
                const response = await axios.get(url);
                console.log("✅ Posts Fetched:", response.data.posts);
                setPosts(response.data.posts);
            } catch (error) {
                console.error(`❌ Error Fetching Posts (${url}):`, error.message);
            }
        };

        fetchPosts();
    }, [config.API_BASE_URL]);

    // ✅ Handle Post Submission
    const handlePost = async () => {
        if (post.trim() === "" || !socket || !config.API_BASE_URL) {
            console.warn("⚠️ Post is empty or WebSocket/API not initialized!");
            return;
        }

        console.log("📤 Sending Post:", post);

        try {
            const token = localStorage.getItem("token");
            if (!token) {
                alert("⚠️ You need to log in before posting.");
                return;
            }

            const response = await axios.post(
                `${config.API_BASE_URL}/api/posts/create`,
                { post },
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            console.log("📥 Response from API:", response.data);

            console.log("✅ Post Created, Sending via WebSocket:", response.data.post);
            socket.emit("create_post", response.data.post);
            setPost("");
        } catch (error) {
            console.error("❌ Network/API Error:", error.message);
        }
    };

    return (
        <div>
            <h1>Scan Chat</h1>

            {/* ✅ Show Config (For Debugging) */}
            <p><strong>API Base URL:</strong> {config.API_BASE_URL || "Loading..."}</p>
            <p><strong>WebSocket URL:</strong> {config.SOCKET_SERVER_URL || "Loading..."}</p>

            {/* ✅ Post Input Box */}
            <div>
                <textarea
                    value={post}
                    onChange={(e) => setPost(e.target.value)}
                    placeholder="Type your post..."
                />
                <button onClick={handlePost}>Post</button>
            </div>

            {/* ✅ Display Posts */}
            <div>
                {posts.length === 0 ? (
                    <p>No posts available, make some posts</p>
                ) : (
                    posts.map((post) => (
                        <div key={post.post_id}>
                            <p>{post.post}</p>
                            <small>
                                Posted by {post.user_id} on{" "}
                                {new Date(post.date_post_created).toLocaleString()}
                            </small>
                            <hr />
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default Chat;
