import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";

const SOCKET_SERVER_URL = "http://localhost:5000"; // Adjust based on backend URL

const Chat = () => {
    const navigate = useNavigate();
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        console.log("Authentication check is temporarily disabled!");

        // 🚀 Temporarily disabled token check to allow direct access
        // const token = localStorage.getItem("token");
        // if (!token) {
        //     alert("Access denied! Redirecting to login.");
        //     navigate("/login");
        //     return;
        // }

        // Connect to socket.io
        const newSocket = io(SOCKET_SERVER_URL);
        setSocket(newSocket);

        newSocket.on("receive_message", (msg) => {
            setMessages((prevMessages) => [...prevMessages, msg]);
        });

        newSocket.on("update_online_users", (users) => {
            setOnlineUsers(users);
        });

        return () => newSocket.disconnect();
    }, []);

    const sendMessage = () => {
        if (message.trim() && socket) {
            socket.emit("send_message", { text: message });
            setMessage("");
        }
    };

    return (
        <div style={{ display: "flex", height: "100vh" }}>
            {/* Online Users Panel */}
            <div style={{ width: "20%", background: "#222", color: "#fff", padding: "10px" }}>
                <h3>Online Users</h3>
                <ul>
                    {onlineUsers.map((user, index) => (
                        <li key={index}>{user}</li>
                    ))}
                </ul>
            </div>

            {/* Chat Box */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "20px" }}>
                <h2>Chat Room</h2>
                <div style={{ flex: 1, border: "1px solid #ccc", padding: "10px", overflowY: "auto", background: "#f9f9f9" }}>
                    {messages.map((msg, index) => (
                        <div key={index} style={{ margin: "5px 0", padding: "10px", background: "#ddd" }}>
                            {msg.text}
                        </div>
                    ))}
                </div>

                {/* Input Area */}
                <div style={{ display: "flex", marginTop: "10px" }}>
                    <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Type a message..."
                        style={{ flex: 1, padding: "10px", fontSize: "16px" }}
                    />
                    <button onClick={sendMessage} style={{ padding: "10px", background: "blue", color: "white" }}>
                        Send
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Chat;
