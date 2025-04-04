import React, { useState } from "react";
import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api/communities/create";

const CreateCommunityForm = ({ setCommunities }) => {
    const [communityName, setCommunityName] = useState("");
    const [interestTag, setInterestTag] = useState(""); // Interest tag
    const [error, setError] = useState("");

    const handleCreateCommunity = async () => {
        if (!communityName.trim() || !interestTag) {
            setError("Community name and interest tag are required.");
            return;
        }

        try {
            console.log("📤 Creating Community:", communityName);
            const token = localStorage.getItem("token");

            if (!token) {
                alert("⚠️ You need to log in before creating a community.");
                return;
            }

            const response = await axios.post(
                API_URL,
                { name: communityName, interest: interestTag },
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            console.log("✅ Community Created:", response.data);
            setCommunities((prev) => [...prev, response.data]);
            setCommunityName(""); // Reset input
            setInterestTag("");
        } catch (error) {
            console.error("❌ Error creating community:", error.message);
            setError("Failed to create community.");
        }
    };

    return (
        <div className="create-community-form">
            <h3>Create a Community</h3>
            {error && <p className="error">{error}</p>}

            <input
                type="text"
                placeholder="Community Name"
                value={communityName}
                onChange={(e) => setCommunityName(e.target.value)}
            />

            <select value={interestTag} onChange={(e) => setInterestTag(e.target.value)}>
                <option value="">Select Interest</option>
                <option value="Blockchain">Blockchain</option>
                <option value="Crypto">Crypto</option>
                <option value="Forex">Forex</option>
            </select>

            <button onClick={handleCreateCommunity}>Create Community</button>
        </div>
    );
};

export default CreateCommunityForm;
