import React, { useState, useEffect, useCallback } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import imageCompression from "browser-image-compression";
import { formatDistanceToNow } from "date-fns";
import "../styles/Chat.css";
import "../styles/button.css";  // Make sure this path is correct depending on your folder structure
import { ToastContainer, toast } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';


import Button from "../components/Button"; // Import the new Button component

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
    const [editingCommentPostId, setEditingCommentPostId] = useState(null);
    const [newComment, setNewComment] = useState("");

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
    const [showCreateForm, setShowCreateForm] = useState(false);
const [communityName, setCommunityName] = useState("");
const [selectedInterest, setSelectedInterest] = useState("");
const [interests, setInterests] = useState([]);

useEffect(() => {
    const fetchInterests = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/interests`);
            console.log(res.data); // Debug to see if you're getting the expected data
            console.log("🧪 Interests fetched:", res.data);
            setInterests(res.data);
        } catch (err) {
            console.error("❌ Error fetching interests:", err);
            toast.error("Failed to load interests");
        }
    };

    fetchInterests();
}, [API_BASE_URL]);
const handleCreateCommunity = async () => {
    const token = localStorage.getItem("token");

    if (!communityName || !selectedInterest || !token) {
        setError("Community name and interest are required.");
        return;
    }

    try {
        await axios.post(
            `${API_BASE_URL}/communities/create`,
            { name: communityName, interest: selectedInterest },
            {
                headers: { Authorization: `Bearer ${token}` },
            }
        );
        setCommunityName("");
        setSelectedInterest("");
        setShowCreateForm(false);

        // Refresh community list
        const res = await axios.get(`${API_BASE_URL}/communities`);
        setCommunities(res.data.communities);
    } catch (err) {
        console.error("Error creating community:", err);
        setError("Failed to create community.");
    }
};

<Button onClick={() => setShowCreateForm((prev) => !prev)}>
    {showCreateForm ? "Cancel" : "➕ Create Community"}
</Button>

{showCreateForm && (
    <div className="create-community-form">
        <input
            type="text"
            placeholder="Community name"
            value={communityName}
            onChange={(e) => setCommunityName(e.target.value)}
        />
        <select
            value={selectedInterest}
            onChange={(e) => setSelectedInterest(e.target.value)}
        >
            <option value="">Select interest</option>
            {interests.map((interest) => (
                <option key={interest.id} value={interest.name}>
                    {interest.name}
                </option>
            ))}
        </select>
        <Button onClick={handleCreateCommunity}>Create</Button>
    </div>
)};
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
            toast.success("✅ Post created successfully!");
        } catch (err) {
            console.error("Post error:", err);
            setError("Failed to post. Please try again.");
        }
    };

    const handleDeletePost = async (postId) => {
        const token = localStorage.getItem("token");
        try {
            await axios.delete(`${API_BASE_URL}/posts/${postId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setPosts((prev) => prev.filter((p) => p.post_id !== postId));
        } catch (err) {
            console.error("Delete post error:", err);
        }
    };

    const handleLikePost = async (postId) => {
        const token = localStorage.getItem("token");
        try {
            const res = await axios.post(
                `${API_BASE_URL}/posts/like/${postId}`,
                {},
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            setPosts((prev) =>
                prev.map((post) =>
                    post.post_id === postId
                        ? { ...post, likes: Array.isArray(res.data.likes) ? res.data.likes : [] }
                        : post
                )
            );
        } catch (err) {
            console.error("Like post error:", err);
        }
    };

    const handleCommentChange = (e) => {
        setNewComment(e.target.value);
    };

    const handleCommentSubmit = async (postId) => {
        if (!newComment.trim()) return;

        const token = localStorage.getItem("token");
        try {
            const res = await axios.post(
                `${API_BASE_URL}/comments/create`,
                { post_id: postId, comment: newComment },
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );

            setPosts((prev) =>
                prev.map((post) =>
                    post.post_id === postId
                        ? {
                              ...post,
                              comments: Array.isArray(post.comments)
                                  ? [res.data.comment, ...post.comments]
                                  : [res.data.comment],
                          }
                        : post
                )
            );

            // Clear the comment textarea after submission
            setNewComment("");
            setEditingCommentPostId(null);
        } catch (err) {
            console.error("Comment post error:", err);
        }
    };

    const handleShowCommentBox = (postId) => {
        setEditingCommentPostId(postId);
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
                <center><h1>Nai Chat</h1></center>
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
                                <div key={i} className="preview-wrapper">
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
                    <Button onClick={handlePost}>Post</Button>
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
                                        <Button className="delete-button" onClick={() => handleDeletePost(post.post_id)}>
                                            🗑 Delete
                                        </Button>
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
                                <div className="post-actions">
                                    <Button
                                        className="like-button"
                                        onClick={() => handleLikePost(post.post_id)}
                                    >
                                        👍 Like ({Array.isArray(post.likes) ? post.likes.length : 0})
                                    </Button>
                                    <Button
                                        className="comment-button"
                                        onClick={() => handleShowCommentBox(post.post_id)}
                                    >
                                        💬 Comment
                                    </Button>
                                </div>

                                {/* Comment Section */}
                                {editingCommentPostId === post.post_id && (
                                    <div className="comment-box">
                                        <textarea
                                            value={newComment}
                                            onChange={handleCommentChange}
                                            placeholder="Write a comment..."
                                        />
                                        <Button onClick={() => handleCommentSubmit(post.post_id)}>
                                            Submit Comment
                                        </Button>
                                    </div>
                                )}

                                <div className="comments-section">
                                    {Array.isArray(post.comments) && post.comments.length > 0 ? (
                                        post.comments.map((comment) => (
                                            <div key={comment.comment_id} className="comment">
                                                <strong>{comment.username}</strong>: {comment.comment}
                                            </div>
                                        ))
                                    ) : (
                                        <p>No comments yet.</p>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Pagination */}
                <div className="pagination">
                    <Button
                        onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                    >
                        Previous
                    </Button>
                    <span>
                        Page {currentPage} of {totalPages}
                    </span>
                    <Button
                        onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                    >
                        Next
                    </Button>
                </div>
            </div>

            {/* 📢 Sidebar - Communities */}
            <div className="chat-sidebar-right">
                <h3>Communities</h3>
                <Button onClick={() => setShowCreateForm((prev) => !prev)}>
    {showCreateForm ? "Cancel" : "➕ Create Community"}
</Button>

{showCreateForm && (
    <div className="create-community-form">
        <input
            type="text"
            placeholder="Community name"
            value={communityName}
            onChange={(e) => setCommunityName(e.target.value)}
        />
        <select
            value={selectedInterest}
            onChange={(e) => setSelectedInterest(e.target.value)}
        >
            <option value="">Select interest</option>
            {interests.map((interest) => (
                <option key={interest.id} value={interest.name}>
                    {interest.name}
                </option>
            ))}
        </select>
        <Button onClick={handleCreateCommunity}>Create</Button>
    </div>
)}

                <ul>
                    {communities.length === 0 ? (
                        <p>No communities available</p>
                    ) : (
                        communities.map((community) => (
                            <li key={community.community_id} className="community-item">
                                <strong>{community.name}</strong>
                                <p>{community.description}</p>
                            </li>
                        ))
                    )}
                </ul>
                <ToastContainer position="top-right" autoClose={3000} />
            </div>
        </div>
    );
};

export default Chat;
