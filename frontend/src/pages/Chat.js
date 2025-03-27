import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";

const SOCKET_SERVER_URL = "http://localhost:5001"; // ✅ Connect to Node.js WebSocket server

const Chat = () => {
    const navigate = useNavigate();
    const [post, setPost] = useState("");
    const [posts, setPosts] = useState([]);
    const [socket, setSocket] = useState(null);  // ✅ Store socket in state

    // ✅ Connect to WebSocket server when component mounts
    useEffect(() => {
        const newSocket = io(SOCKET_SERVER_URL, {
            transports: ["websocket"],  
            withCredentials: true
        });

        setSocket(newSocket);  // ✅ Store socket instance in state

        newSocket.on("connect", () => {
            console.log("✅ Connected to WebSocket server");
        });

        newSocket.on("disconnect", (reason) => {
            console.error("❌ Disconnected from WebSocket:", reason);
        });

        newSocket.on("new_post", (newPost) => {
            console.log("📩 Received new post:", newPost);
            setPosts((prevPosts) => [...prevPosts, newPost]);
        });

        return () => {
            console.log("🔻 Closing WebSocket connection");
            newSocket.off("new_post");
            newSocket.disconnect();
        };
    }, []);  // ✅ Empty dependency array ensures WebSocket is created only once

    // ✅ Handle posting a new message
    const handlePost = () => {
        if (post.trim() === "" || !socket) return;

        socket.emit("create_post", { post });  // ✅ Send post via WebSocket
        setPost("");  
    };

    return (
        <div>
            <h2>What is on your mind?</h2>
            <input type="text" value={post} onChange={(e) => setPost(e.target.value)} />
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
