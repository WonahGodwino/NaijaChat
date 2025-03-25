import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";

const SOCKET_SERVER_URL = "http://localhost:5000";

const Chat = () => {
    console.log("Chat component loaded!");

    const navigate = useNavigate();
    const [post, setPost] = useState("");
    const [posts, setPosts] = useState([]);
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        console.log("Checking authentication...");
        const token = localStorage.getItem("token");
        if (!token) {
            console.error("No token found! Redirecting...");
            alert("Access denied! Redirecting to login.");
            navigate("/login");
            return;
        }

        console.log("Connecting to Socket.io...");
        const newSocket = io(SOCKET_SERVER_URL, {
            query: { token },
        });

        setSocket(newSocket);

        newSocket.on("new_post", (newPost) => {
            console.log("New post received:", newPost);
            setPosts((prevPosts) => [newPost, ...prevPosts]); // Add new post at the top
        });

        return () => newSocket.disconnect();
    }, [navigate]);

    useEffect(() => {
        const fetchPosts = async () => {
            try {
                const response = await fetch("http://localhost:5000/api/posts");
                const data = await response.json();
                setPosts(data.posts);  // ✅ FIXED: Set `posts` properly
            } catch (error) {
                console.error("Error fetching posts:", error);
            }
        };

        fetchPosts();
    }, []);

    const createPost = async () => {
        if (post.trim() && socket) {
            console.log("Creating post:", post);
            try {
                const token = localStorage.getItem("token");
                const response = await fetch("http://localhost:5000/api/posts/create", {  // ✅ FIXED: Correct API path
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ post }),
                });

                if (!response.ok) {
                    throw new Error("Failed to create post");
                }

                const result = await response.json();
                console.log("Post created successfully:", result);

                // ✅ FIXED: Show post immediately
                setPosts((prevPosts) => [result.post, ...prevPosts]);

                setPost(""); // Clear input
            } catch (error) {
                console.error("Error posting:", error);
            }
        }
    };

    return (
        <div style={{ display: "flex", height: "100vh" }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "20px" }}>
                <h2>Community Posts</h2>

                {/* Post Creation Box */}
                <div style={{ display: "flex", marginBottom: "20px" }}>
                    <input
                        type="text"
                        value={post}
                        onChange={(e) => setPost(e.target.value)}
                        placeholder="Write a post..."
                        style={{ flex: 1, padding: "10px", fontSize: "16px" }}
                    />
                    <button onClick={createPost} style={{ padding: "10px", background: "blue", color: "white" }}>
                        Post
                    </button>
                </div>

                {/* Posts List */}
                <div style={{ flex: 1, border: "1px solid #ccc", padding: "10px", overflowY: "auto", background: "#f9f9f9" }}>
                    {posts.map((postItem) => (
                        <div key={postItem.post_id} style={{ margin: "10px 0", padding: "10px", background: "#ddd" }}>
                            <p>{postItem.post}</p>
                            <small style={{ color: "gray" }}>Posted on: {postItem.date_post_created}</small>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Chat;
