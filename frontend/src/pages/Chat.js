import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";

const SOCKET_SERVER_URL = "http://localhost:5001"; // ✅ Connect to Node.js WebSocket server
const API_BASE_URL = "http://localhost:5001"; // ✅ API base URL for fetching posts

const Chat = () => {
    const navigate = useNavigate();
    const [post, setPost] = useState("");
    const [posts, setPosts] = useState([]);
    const [socket, setSocket] = useState(null);

    // ✅ Connect to WebSocket server & Fetch existing posts
    useEffect(() => {
        const newSocket = io(SOCKET_SERVER_URL, {
            transports: ["websocket"],  
            withCredentials: true
        });

        setSocket(newSocket);

        newSocket.on("connect", () => {
            console.log("✅ Connected to WebSocket server");
        });

        newSocket.on("disconnect", (reason) => {
            console.error("❌ Disconnected from WebSocket:", reason);
        });

        newSocket.on("new_post", (newPost) => {
            console.log("📩 Received new post:", newPost);
            setPosts((prevPosts) => [newPost, ...prevPosts]); // ✅ Add new post at the top
        });

        // ✅ Fetch existing posts from MongoDB
        const fetchPosts = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/posts`);
                if (!response.ok) throw new Error("Failed to fetch posts");

                const data = await response.json();
                setPosts(data);
            } catch (error) {
                console.error("❌ Error fetching posts:", error);
            }
        };

        fetchPosts();

        return () => {
            console.log("🔻 Closing WebSocket connection");
            newSocket.off("new_post");
            newSocket.disconnect();
        };
    }, []);

    // ✅ Handle posting a new message
    const handlePost = () => {
        if (post.trim() === "" || !socket) return;

        socket.emit("create_post", { post });  // ✅ Send post via WebSocket
        setPost("");  
    };

    return (
        <div>
            <h2>What is on your mind?</h2>
            <input 
                type="text" 
                value={post} 
                onChange={(e) => setPost(e.target.value)} 
                placeholder="Type your message..."
            />
            <button onClick={handlePost}>Post</button>
            <div>
                {posts.length ? posts.map((p, index) => (
                    <div key={index}>{p.post}</div>
                )) : <p>No posts yet.</p>}
            </div>
        </div>
    );
};

export default Chat;
