import React, { useState, useEffect, useCallback } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../styles/Chat.css"; // Ensure this CSS file exists!

const DEFAULT_AVATAR_URL = "https://ui-avatars.com/api/?name=";

// Utility function to format names for the avatar URL (trims spaces and replaces them with '+')
const formatName = (name) => {
    return name.trim().replace(/\s+/g, '+');
};

const Chat = () => {
    const [socket, setSocket] = useState(null);
    const [post, setPost] = useState("");
    const [posts, setPosts] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [communities, setCommunities] = useState([]);
    const [error, setError] = useState(null); // For error handling in the UI
    const navigate = useNavigate();

    const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
    const SOCKET_SERVER_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5001";

    // Fetch user details on mount
    useEffect(() => {
        const fetchUserDetails = async () => {
            const userId = localStorage.getItem("user_id");
            if (!userId) {
                setError("⚠️ User ID not found in local storage.");
                return;
            }

            try {
                const response = await axios.get(`${API_BASE_URL}/api/users/${userId}`);
                const { name, avatar } = response.data;

                // Format name for avatar URL and set it to localStorage
                localStorage.setItem("user_avatar", avatar || `${DEFAULT_AVATAR_URL}${formatName(name)}`);
                localStorage.setItem("user_name", name);
            } catch (error) {
                console.error("❌ Error fetching user details:", error.message);
                setError("❌ Failed to fetch user details. Please try again.");
            }
        };

        fetchUserDetails();
    }, []);

    // Setup WebSocket connection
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

    // Fetch posts from API
    const fetchPosts = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/posts`);
            const sortedPosts = response.data.posts.sort((a, b) => new Date(b.date_post_created) - new Date(a.date_post_created));
            setPosts(sortedPosts);
        } catch (error) {
            console.error("❌ Error fetching posts:", error.message);
            setError("❌ Failed to fetch posts. Please try again.");
        }
    }, [API_BASE_URL]);

    // Fetch communities
    useEffect(() => {
        const fetchCommunities = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/communities`);
                setCommunities(response.data.communities);
            } catch (error) {
                console.error("❌ Error fetching communities:", error.message);
                setError("❌ Failed to fetch communities. Please try again.");
            }
        };
        fetchCommunities();
    }, [API_BASE_URL]);

    // Handle post submission
    const handlePost = async () => {
        if (!post.trim() || !socket) return;

        try {
            const token = localStorage.getItem("token");
            if (!token) {
                setError("⚠️ Please log in to post.");
                return;
            }

            const response = await axios.post(
                `${API_BASE_URL}/api/posts/create`,
                { post },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            socket.emit("create_post", response.data.post);
            setPost(""); // Clear the post input after successful submission
        } catch (error) {
            console.error("❌ Failed to post:", error.message);
            setError("❌ Failed to create a post. Please try again.");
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
                {/* Display error messages */}
                {error && <p className="error-message">{error}</p>}
                <div className="post-box">
                    <textarea
                        value={post}
                        onChange={(e) => setPost(e.target.value)}
                        placeholder="Type your post..."
                        rows={4}
                    />
                    <button onClick={handlePost} disabled={!post.trim() || !socket}>
                        Post
                    </button>
                </div>
                <div className="posts">
                    {posts.length === 0 ? (
                        <p>No posts available.</p>
                    ) : (
                        posts.map((post) => (
                            <div key={post.post_id} className="post-card">
                                <p>{post.post}</p>
                                <small>By {post.username} — {new Date(post.date_post_created).toLocaleString()}</small>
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
