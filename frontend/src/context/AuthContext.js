import React, { createContext, useState } from "react";

export const AuthContext = createContext(); // ✅ Ensure correct export

export const AuthProvider = ({ children }) => {  // ✅ Fix named export
    const [token, setToken] = useState(localStorage.getItem("token"));

    const login = (jwt) => {
        localStorage.setItem("token", jwt);
        setToken(jwt);
    };

    return (
        <AuthContext.Provider value={{ token, login }}>
            {children}
        </AuthContext.Provider>
    );
};
