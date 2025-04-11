import React, { useState, useEffect, useCallback } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../styles/Chat.css";
import { formatDistanceToNow, format } from "date-fns"; // Importing date-fns

const DEFAULT_AVATAR_URL = "https://ui-avatars.com/api/?name=";

const formatName = (name) => name.trim().replace(/\s+/g, '+');

const Chat = () => {
    const [socket, setSocket] = useState(null);
    const [post, setPost] = useState("");
    const [posts, setPosts] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [communities, setCommunities] = useState([]);
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);  // Track current page
    const [totalPages, setTotalPages] = useState(1);  // Track total pages
    const [postsPerPage] = useState(10);  // Set posts per page (can be dynamic if needed)
    
    const navigate = useNavigate();

    const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
    const SOCKET_SERVER_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5001";

    const userId = localStorage.getItem("user_id");
    const userName = localStorage.getItem("user_name");

    // Fetch user details
    useEffect(() => {
        const fetchUserDetails = async () => {
            if (!userId) {
                setError("⚠️ User ID not found in local storage.");
                return;
            }

            try {
                const response = await axios.get(`${API_BASE_URL}/api/users/${userId}`);
                const { name, avatar } = response.data;
                localStorage.setItem("user_avatar", avatar || `${DEFAULT_AVATAR_URL}${formatName(name)}`);
                localStorage.setItem("user_name", name);
            } catch (error) {
                console.error("❌ Error fetching user details:", error.message);
                setError("❌ Failed to fetch user details. Please try again.");
            }
        };

        fetchUserDetails();
    }, [userId]);

    // Connect to WebSocket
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
            setPosts((prev) => [newPost, ...prev]);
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

    // Fetch posts with pagination
    const fetchPosts = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/posts`, {
                params: {
                    page: currentPage,
                    limit: postsPerPage
                }
            });
            const sortedPosts = response.data.posts.sort(
                (a, b) => new Date(b.date_post_created) - new Date(a.date_post_created)
            );
            setPosts(sortedPosts);
            setTotalPages(response.data.total_pages);  // Update total pages based on backend response
        } catch (error) {
            console.error("❌ Error fetching posts:", error.message);
            setError("❌ Failed to fetch posts. Please try again.");
        }
    }, [API_BASE_URL, currentPage, postsPerPage]);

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

    // Call fetchPosts when currentPage or postsPerPage changes
    useEffect(() => {
        fetchPosts();
    }, [fetchPosts]);

    // Handle new post creation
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
            setPost("");
        } catch (error) {
            console.error("❌ Failed to post:", error.message);
            setError("❌ Failed to create a post. Please try again.");
        }
    };

    // Handle delete post
    const handleDeletePost = async (postId) => {
        const token = localStorage.getItem("token");
        try {
            await axios.delete(`${API_BASE_URL}/api/posts/${postId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setPosts((prev) => prev.filter((p) => p.post_id !== postId));
        } catch (err) {
            console.error("❌ Failed to delete post:", err.message);
        }
    };

    // Pagination controls
    const handlePreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1);
        }
    };

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(prev => prev + 1);
        }
    };

    return (
        <div className="chat-container">
            {/* 🟢 Left - Online Users */}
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
                                    src={user.avatar || `${DEFAULT_AVATAR_URL}${formatName(user.username)}`}
                                    alt="avatar"
                                    className="avatar"
                                />
                                <span>{user.username}</span>
                            </li>
                        ))
                    )}
                </ul>
            </div>

            {/* 📝 Center - Posts */}
            <div className="chat-center">
                <h1>Scan Chat</h1>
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
                                <div className="post-header">
                                    <img
                                        src={post.avatar || `${DEFAULT_AVATAR_URL}${formatName(post.username)}`}
                                        alt="avatar"
                                        className="avatar"
                                    />
                                    <div>
                                        <strong>{post.username}</strong>
                                        <br />
                                        {/* Date formatting with date-fns */}
                                        <small>
                                            {formatDistanceToNow(new Date(post.date_post_created), { addSuffix: true })} 
                                        </small>
                                    </div>
                                    {post.user_id === userId && (
                                        <button className="delete-button" onClick={() => handleDeletePost(post.post_id)}>
                                            🗑 Delete
                                        </button>
                                    )}
                                </div>
                                <p className="post-content">{post.post}</p>

                                {/* 💬 Comments section placeholder */}
                                <div className="comments-section">
                                    <p><i>Comments go here...</i></p>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Pagination Controls */}
                <div className="pagination">
                    <button onClick={handlePreviousPage} disabled={currentPage === 1}>
                        Previous
                    </button>
                    <span>Page {currentPage} of {totalPages}</span>
                    <button onClick={handleNextPage} disabled={currentPage === totalPages}>
                        Next
                    </button>
                </div>
            </div>

            {/* 🏛️ Right - Communities */}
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
