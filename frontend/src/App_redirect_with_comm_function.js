import React, { useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Chat from "./pages/Chat";
import Communities from "./pages/Communities";
import Login from "./pages/Login";
import { AuthContext } from "./context/AuthContext";

function App() {
    const { token } = useContext(AuthContext);

    return (
        <Routes>
            {/* ✅ If user is logged in, show Chat.js, otherwise redirect to login */}
            <Route path="/" element={token ? <Chat /> : <Navigate to="/login" />} />
            
            {/* ✅ Protect communities page */}
            <Route path="/communities" element={token ? <Communities /> : <Navigate to="/login" />} />
            
            {/* ✅ If user is already logged in, redirect from login to chat */}
            <Route path="/login" element={!token ? <Login /> : <Navigate to="/" />} />
        </Routes>
    );
}

export default App;
