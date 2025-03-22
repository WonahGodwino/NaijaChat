import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";

const SOCKET_SERVER_URL = "http://localhost:5000"; // Adjust based on backend URL

const Chat = () => {
    console.log("Chat component loaded!"); // Debugging

    const navigate = useNavigate();
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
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

        newSocket.on("receive_message", (msg) => {
            console.log("Message received:", msg);
            setMessages((prevMessages) => [...prevMessages, msg]);
        });

        newSocket.on("update_online_users", (users) => {
            console.log("Online users updated:", users);
            setOnlineUsers(users);
        });

        return () => newSocket.disconnect();
    }, [navigate]);

    const sendMessage = () => {
        if (message.trim() && socket) {
            console.log("Sending message:", message);
            socket.emit("send_message", { text: message });
            setMessage("");
        }
    };

    return (
        <div style={{ display: "flex", height: "100vh" }}>
            <div style={{ width: "20%", background: "#222", color: "#fff", padding: "10px" }}>
                <h3>Online Users</h3>
                <ul>
                    {onlineUsers.map((user, index) => (
                        <li key={index}>{user}</li>
                    ))}
                </ul>
            </div>

            <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "20px" }}>
                <h2>Chat Room</h2>
                <div style={{ flex: 1, border: "1px solid #ccc", padding: "10px", overflowY: "auto", background: "#f9f9f9" }}>
                    {messages.map((msg, index) => (
                        <div key={index} style={{ margin: "5px 0", padding: "10px", background: "#ddd" }}>
                            {msg.text}
                        </div>
                    ))}
                </div>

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
