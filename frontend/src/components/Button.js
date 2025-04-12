import React from "react";
import "../styles/button.css"; // Create a CSS file to handle the button styles

const Button = ({ onClick, children, className = "", disabled = false }) => {
    return (
        <button
            onClick={onClick}
            className={`button ${className}`}
            disabled={disabled}
        >
            {children}
        </button>
    );
};

export default Button;
