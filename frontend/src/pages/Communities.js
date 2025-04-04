import React, { useState, useEffect } from "react";
import axios from "axios";
import CreateCommunityForm from "../components/CreateCommunityForm";
import CommunityList from "../components/CommunityList";
import "../styles/Communities.css"; // Import the CSS file

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api/communities";

const Community = () => {
    const [communities, setCommunities] = useState([]);

    // ✅ Fetch all communities from API
    useEffect(() => {
        const fetchCommunities = async () => {
            try {
                console.log("📡 Fetching communities...");
                const response = await axios.get(`${API_URL}/communities`);
                console.log("✅ Communities Loaded:", response.data.communities);
                setCommunities(response.data.communities);
            } catch (error) {
                console.error("❌ Failed to fetch communities:", error.message);
            }
        };

        fetchCommunities();
    }, []);

    return (
        <div className="community-container">
            <h1>Communities</h1>

            {/* ✅ Form to create a community */}
            <CreateCommunityForm setCommunities={setCommunities} />

            {/* ✅ List of communities with join button */}
            <CommunityList communities={communities} />
        </div>
    );
};

export default Community;
