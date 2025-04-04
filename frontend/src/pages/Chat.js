import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const DEFAULT_AVATAR_URL = "https://www.example.com/default-avatar.png";

const Chat = () => {
    const [socket, setSocket] = useState(null);
    const [post, setPost] = useState("");
    const [posts, setPosts] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [communities, setCommunities] = useState([]);
    const navigate = useNavigate();

    const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
    const SOCKET_SERVER_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5001";

    // ✅ Fetch User Details & Store Defaults
    useEffect(() => {
        const fetchUserDetails = async () => {
            const userId = localStorage.getItem("user_id");
            if (!userId) return;

            try {
                const response = await axios.get(`${API_BASE_URL}/api/users/${userId}`);
                const { name, avatar } = response.data;

                localStorage.setItem("user_avatar", avatar || DEFAULT_AVATAR_URL);
                localStorage.setItem("user_name", name);
            } catch (error) {
                console.error("❌ Error fetching user details:", error.message);
            }
        };
        fetchUserDetails();
    }, []);

    // ✅ Establish WebSocket
    useEffect(() => {
        const newSocket = io(SOCKET_SERVER_URL, {
            reconnectionAttempts: 5,
            reconnectionDelay: 2000,
        });

        setSocket(newSocket);

        newSocket.on("connect", () => {
            console.log("✅ Connected to WebSocket:", newSocket.id);
        });

        newSocket.on("new_post", (newPost) => {
            setPosts((prevPosts) => [newPost, ...prevPosts]);
        });

        newSocket.on("online_users", (users) => {
            setOnlineUsers(users);
        });

        newSocket.on("disconnect", () => {
            console.warn("❌ WebSocket Disconnected");
        });

        return () => {
            newSocket.disconnect();
        };
    }, []);

    // ✅ Fetch Existing Posts
    useEffect(() => {
        const fetchPosts = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/posts`);
                setPosts(response.data.posts);
            } catch (error) {
                console.error(`❌ Error Fetching Posts (${API_BASE_URL}/posts):`, error.message);
            }
        };
        fetchPosts();
    }, [API_BASE_URL]);

    // ✅ Fetch Available Communities
    useEffect(() => {
        const fetchCommunities = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/api/communities`);
                setCommunities(response.data.communities);
            } catch (error) {
                console.error("❌ Error Fetching Communities:", error.message);
            }
        };
        fetchCommunities();
    }, [API_BASE_URL]);

    // ✅ Handle Post Submission
    const handlePost = async () => {
        if (!post.trim() || !socket) return;

        try {
            const token = localStorage.getItem("token");
            if (!token) return alert("⚠️ Please log in to post.");

            const response = await axios.post(
                `${API_BASE_URL}/api/posts/create`,
                { post },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            socket.emit("create_post", response.data.post);
            setPost("");
        } catch (error) {
            console.error("❌ Failed to post:", error.message);
        }
    };

    return (
        <div style={{ display: "flex", height: "100vh", fontFamily: "Arial" }}>
            {/* 🟢 Left Sidebar - Online Users */}
            <div style={{ width: "20%", padding: "10px", borderRight: "2px solid #ccc", background: "#f9f9f9" }}>
                <h3>🟢 Online Users</h3>
                <ul style={{ listStyleType: "none", padding: 0 }}>
                    {onlineUsers.length === 0 ? (
                        <p>No users online</p>
                    ) : (
                        onlineUsers.map((user) => (
                            <li key={user.user_id} style={{ marginBottom: "8px", display: "flex", alignItems: "center" }}>
                                <img
                                    src={user.avatar || DEFAULT_AVATAR_URL}
                                    alt="avatar"
                                    style={{ width: "30px", height: "30px", borderRadius: "50%", marginRight: "8px" }}
                                />
                                {user.username}
                            </li>
                        ))
                    )}
                </ul>
            </div>

            {/* 📝 Center Panel - Posts */}
            <div style={{ flex: 1, padding: "20px", borderRight: "2px solid #ccc" }}>
                <h1>Scan Chat</h1>

                {/* Post Input */}
                <div style={{ marginBottom: "20px" }}>
                    <textarea
                        value={post}
                        onChange={(e) => setPost(e.target.value)}
                        placeholder="Type your post..."
                        rows={4}
                        style={{ width: "100%", padding: "10px" }}
                    />
                    <button onClick={handlePost} style={{ marginTop: "10px", padding: "8px 16px" }}>
                        Post
                    </button>
                </div>

                {/* Display Posts */}
                <div>
                    {posts.length === 0 ? (
                        <p>No posts available.</p>
                    ) : (
                        posts.map((post) => (
                            <div key={post.post_id} style={{ border: "1px solid #ddd", padding: "10px", marginBottom: "10px" }}>
                                <p>{post.post}</p>
                                <small>By {post.user_id} — {new Date(post.date_post_created).toLocaleString()}</small>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* 🏛️ Right Sidebar - Communities */}
            <div style={{ width: "20%", padding: "10px", background: "#f9f9f9" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h3>🏛️ Communities</h3>
                    <button onClick={() => navigate("/communities")} style={{ fontSize: "12px" }}>View All</button>
                </div>

                <ul style={{ listStyleType: "none", padding: 0 }}>
                    {communities.length === 0 ? (
                        <p>No communities available</p>
                    ) : (
                        communities.map((c) => <li key={c.id} style={{ marginBottom: "8px" }}>{c.name}</li>)
                    )}
                </ul>
            </div>
        </div>
    );
};

export default Chat;
