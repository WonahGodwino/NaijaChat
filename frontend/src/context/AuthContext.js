import React, { createContext, useState, useEffect, useCallback } from "react";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(localStorage.getItem("access_token"));
    const [refreshToken, setRefreshToken] = useState(localStorage.getItem("refresh_token"));

    // ✅ Function to check and refresh token before it expires
    const checkAndRefreshToken = useCallback(async () => {
        if (!token) return;

        const payload = JSON.parse(atob(token.split(".")[1])); // Decode JWT payload
        const expiryTime = payload.exp * 1000;
        const currentTime = Date.now();
        const bufferTime = 2 * 60 * 1000; // Refresh 2 minutes before expiry

        if (currentTime >= expiryTime - bufferTime) {
            console.log("🔄 Attempting to refresh token...");
            const response = await fetch("/api/auth/refresh", {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${refreshToken}`
                },
            });

            if (response.ok) {
                const data = await response.json();
                localStorage.setItem("access_token", data.access_token);
                setToken(data.access_token);
                console.log("✅ Token refreshed successfully!");
            } else {
                console.warn("❌ Refresh token invalid. Logging out...");
                logout();
            }
        }
    }, [token, refreshToken]); // ✅ Include dependencies

    // ✅ Auto-refresh the token periodically
    useEffect(() => {
        checkAndRefreshToken();
        const interval = setInterval(checkAndRefreshToken, 60000); // Check every 1 minute
        return () => clearInterval(interval);
    }, [checkAndRefreshToken]); // ✅ Added `checkAndRefreshToken` to dependencies

    // ✅ Logout function (clears tokens)
    const logout = () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        setToken(null);
        setRefreshToken(null);
        console.log("👋 User logged out!");
    };

    /*
    ✅ Redirecting user login when not logged in is temporarily paused
    ✅ If enabled, this should check if the user has a token, and if not, redirect them to login.
    
    useEffect(() => {
        if (!token) {
            console.warn("⚠️ No token found! Redirecting to login...");
            alert("⚠️ No token found! Redirecting to login...");
            navigate("/login");  // ❌ Temporarily Disabled Redirect to Login
        } else {
            console.log("✅ Token found! User is authenticated.");
        }
    }, [token, navigate]);
    */

    return (
        <AuthContext.Provider value={{ token, setToken, refreshToken, setRefreshToken, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
