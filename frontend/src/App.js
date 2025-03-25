import React from "react";
import { Routes, Route } from "react-router-dom";
import Chat from "./pages/Chat";
import Communities from "./pages/Communities";
import { AuthProvider } from "./context/AuthContext"; // ✅ Ensure AuthProvider is used correctly

function App() {
    return (
        <AuthProvider>
            <Routes>
                {/* ✅ Default page is Chat.js */}
                <Route path="/" element={<Chat />} />
                <Route path="/communities" element={<Communities />} />
            </Routes>
        </AuthProvider>
    );
}

export default App;
