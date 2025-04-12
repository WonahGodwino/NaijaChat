import React, { useState, useEffect, useCallback } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import imageCompression from "browser-image-compression";
import { formatDistanceToNow } from "date-fns";
import "../styles/Chat.css";

const DEFAULT_AVATAR_URL = "https://ui-avatars.com/api/?name=";
const formatName = (name) => name.trim().replace(/\s+/g, '+');

const Chat = () => {
    const [socket, setSocket] = useState(null);
    const [post, setPost] = useState("");
    const [images, setImages] = useState([]);
    const [imagePreviews, setImagePreviews] = useState([]);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [posts, setPosts] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [communities, setCommunities] = useState([]);
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [postsPerPage] = useState(10);

    const navigate = useNavigate();
    const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
    const SOCKET_SERVER_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5001";
    const userId = localStorage.getItem("user_id");

    useEffect(() => {
        const fetchUserDetails = async () => {
            if (!userId) return setError("User ID not found in local storage.");
            try {
                const { data } = await axios.get(`${API_BASE_URL}/api/users/${userId}`);
                localStorage.setItem("user_avatar", data.avatar || `${DEFAULT_AVATAR_URL}${formatName(data.name)}`);
                localStorage.setItem("user_name", data.name);
            } catch (err) {
                console.error("User fetch error:", err);
                setError("Failed to fetch user profile.");
            }
        };
        fetchUserDetails();
    }, [userId]);

    useEffect(() => {
        const newSocket = io(SOCKET_SERVER_URL);
        setSocket(newSocket);

        newSocket.on("connect", () => console.log("WebSocket connected:", newSocket.id));
        newSocket.on("new_post", (newPost) => setPosts((prev) => [newPost, ...prev]));
        newSocket.on("online_users", (users) => setOnlineUsers(users));
        newSocket.on("disconnect", () => console.warn("WebSocket disconnected"));

        return () => newSocket.disconnect();
    }, []);

    const fetchPosts = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/posts`, {
                params: { page: currentPage, limit: postsPerPage },
            });

            const sorted = response.data.posts.sort(
                (a, b) => new Date(b.date_post_created) - new Date(a.date_post_created)
            );

            setPosts(sorted);
            setTotalPages(response.data.total_pages);
        } catch (err) {
            console.error("Post fetch error:", err);
            setError("Failed to load posts.");
        }
    }, [API_BASE_URL, currentPage, postsPerPage]);

    useEffect(() => {
        fetchPosts();
    }, [fetchPosts]);

    useEffect(() => {
        const fetchCommunities = async () => {
            try {
                const res = await axios.get(`${API_BASE_URL}/communities`);
                setCommunities(res.data.communities);
            } catch (err) {
                console.error("Community fetch error:", err);
            }
        };
        fetchCommunities();
    }, [API_BASE_URL]);

    const handleImageSelect = async (e) => {
        const files = Array.from(e.target.files);
        const previews = [];
        const compressedImages = [];

        for (let file of files) {
            try {
                const compressed = await imageCompression(file, {
                    maxSizeMB: 1,
                    maxWidthOrHeight: 800,
                    useWebWorker: true,
                });
                compressedImages.push(compressed);
                previews.push(URL.createObjectURL(compressed));
            } catch (err) {
                console.error("Image compression error:", err);
            }
        }

        setImages((prev) => [...prev, ...compressedImages]);
        setImagePreviews((prev) => [...prev, ...previews]);
    };

    const handleRemoveImage = (index) => {
        const newImages = [...images];
        const newPreviews = [...imagePreviews];
        newImages.splice(index, 1);
        newPreviews.splice(index, 1);
        setImages(newImages);
        setImagePreviews(newPreviews);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        const input = { target: { files: e.dataTransfer.files } };
        handleImageSelect(input);
    };

    const handlePost = async () => {
        if (!post.trim() && images.length === 0) return;

        try {
            const token = localStorage.getItem("token");
            if (!token) {
                setError("⚠️ Please log in to post.");
                return;
            }

            const formData = new FormData();
            formData.append("post", post);
            images.forEach((img, i) => formData.append("images", img, img.name));

            const res = await axios.post(`${API_BASE_URL}/api/posts/create`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "multipart/form-data",
                },
                onUploadProgress: (e) => {
                    const percent = Math.round((e.loaded * 100) / e.total);
                    setUploadProgress(percent);
                },
            });

            socket.emit("create_post", res.data.post);
            setPost("");
            setImages([]);
            setImagePreviews([]);
            setUploadProgress(0);
        } catch (err) {
            console.error("Post error:", err);
            setError("Failed to post. Please try again.");
        }
    };

    const handleDeletePost = async (postId) => {
        const token = localStorage.getItem("token");
        try {
            await axios.delete(`${API_BASE_URL}/api/posts/${postId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setPosts((prev) => prev.filter((p) => p.post_id !== postId));
        } catch (err) {
            console.error("Delete post error:", err);
        }
    };

    return (
        <div className="chat-container">
            {/* 👥 Sidebar - Online Users */}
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

                <div className="post-box" onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
                    <textarea
                        value={post}
                        onChange={(e) => setPost(e.target.value)}
                        placeholder="Type your post..."
                        rows={4}
                    />
                    <input type="file" accept="image/*" multiple onChange={handleImageSelect} />
                    
                    {imagePreviews.length > 0 && (
                        <div className="preview-images image-grid">
                            {imagePreviews.map((src, i) => (
                                <div
                                    key={i}
                                    className="preview-wrapper"
                                    draggable
                                    onDragStart={(e) => e.dataTransfer.setData("imageIndex", i)}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => {
                                        const draggedIndex = parseInt(e.dataTransfer.getData("imageIndex"));
                                        if (draggedIndex === i) return;

                                        const updatedPreviews = [...imagePreviews];
                                        const updatedImages = [...images];

                                        const [draggedPreview] = updatedPreviews.splice(draggedIndex, 1);
                                        const [draggedImage] = updatedImages.splice(draggedIndex, 1);

                                        updatedPreviews.splice(i, 0, draggedPreview);
                                        updatedImages.splice(i, 0, draggedImage);

                                        setImagePreviews(updatedPreviews);
                                        setImages(updatedImages);
                                    }}
                                >
                                    <img src={src} alt={`preview-${i}`} className="preview" />
                                    <button
                                        className="remove-btn"
                                        onClick={() => handleRemoveImage(i)}
                                        title="Remove image"
                                    >
                                        ✖
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {uploadProgress > 0 && uploadProgress < 100 && <p>Uploading... {uploadProgress}%</p>}
                    <button onClick={handlePost}>Post</button>
                </div>

                {/* Posts */}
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
                                        <strong>{post.username}</strong><br />
                                        <small>{formatDistanceToNow(new Date(post.date_post_created), { addSuffix: true })}</small>
                                    </div>
                                    {post.user_id === userId && (
                                        <button className="delete-button" onClick={() => handleDeletePost(post.post_id)}>
                                            🗑 Delete
                                        </button>
                                    )}
                                </div>
                                <p className="post-content">{post.post}</p>
                                {post.images && post.images.length > 0 && (
                                    <div className="post-images">
                                        {post.images.map((img, i) => (
                                            <img key={i} src={img} alt={`post-img-${i}`} className="post-img" />
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>

                <div className="pagination">
                    <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>
                        Previous
                    </button>
                    <span>Page {currentPage} of {totalPages}</span>
                    <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                        Next
                    </button>
                </div>
            </div>

            {/* 🏛️ Sidebar - Communities */}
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
                            <li key={c.id} className="community-name">{c.name}</li>
                        ))
                    )}
                </ul>
            </div>
        </div>
    );
};

export default Chat;
