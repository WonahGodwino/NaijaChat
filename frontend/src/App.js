import React from "react";
import { Routes, Route } from "react-router-dom"; // ✅ No BrowserRouter here
import Chat from "./pages/Chat_redirect";
import { AuthProvider } from "./context/AuthContext";

function App() {
    return (
        <AuthProvider>
            <Routes>
                <Route path="/" element={<Chat />} /> {/* ✅ Loads Chat directly */}
            </Routes>
        </AuthProvider>
    );
}

export default App;
