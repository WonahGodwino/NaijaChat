import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../styles/Chat.css"; // Ensure this CSS file exists!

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

    useEffect(() => {
        const fetchPosts = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/posts`);
                const sortedPosts = response.data.posts.sort((a, b) => new Date(b.date_post_created) - new Date(a.date_post_created));
                setPosts(sortedPosts);
            } catch (error) {
                console.error(`❌ Error Fetching Posts (${API_BASE_URL}/posts):`, error.message);
            }
        };
        fetchPosts();
    }, [API_BASE_URL]);

    useEffect(() => {
        const fetchCommunities = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/communities`);
                setCommunities(response.data.communities);
            } catch (error) {
                console.error("❌ Error Fetching Communities:", error.message);
            }
        };
        fetchCommunities();
    }, [API_BASE_URL]);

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
        <div className="chat-container">
            {/* 🟢 Left Panel - Online Users */}
            <div className="chat-sidebar-left">
                <h3>Online Users</h3>
                <ul>
                    {onlineUsers.length === 0 ? (
                        <p>No users online</p>
                    ) : (
                        onlineUsers.map((user) => (
                            <li key={user.user_id} className="online-user">
                                <span className="status-dot"></span>
                                <img
                                    src={user.avatar || DEFAULT_AVATAR_URL}
                                    alt="avatar"
                                    className="avatar"
                                />
                                <span>{user.username}</span>
                            </li>
                        ))
                    )}
                </ul>
            </div>

            {/* 📝 Center Panel - Posts */}
            <div className="chat-center">
                <h1>Scan Chat</h1>
                <div className="post-box">
                    <textarea
                        value={post}
                        onChange={(e) => setPost(e.target.value)}
                        placeholder="Type your post..."
                        rows={4}
                    />
                    <button onClick={handlePost}>Post</button>
                </div>
                <div className="posts">
                    {posts.length === 0 ? (
                        <p>No posts available.</p>
                    ) : (
                        posts.map((post) => (
                            <div key={post.post_id} className="post-card">
                                <p>{post.post}</p>
                                <small>By {post.user_id} — {new Date(post.date_post_created).toLocaleString()}</small>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* 🏛️ Right Panel - Communities */}
            <div className="chat-sidebar-right">
                <div className="communities-header">
                    <h3>Communities</h3>
                    <button onClick={() => navigate("/communities")}>View All</button>
                </div>
                <ul>
                    {communities.length === 0 ? (
                        <p>No communities available</p>
                    ) : (
                        communities.map((c) => (
                            <li key={c.id} className="community-name">
                                {c.name}
                            </li>
                        ))
                    )}
                </ul>
            </div>
        </div>
    );
};

export default Chat;
