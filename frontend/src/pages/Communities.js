import React, { useEffect, useState } from "react";
import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api/communities";
const COMMUNITY_LIST_URL = process.env.REACT_APP_COMMUNITY_LIST_URL || "http://localhost:5000/api/community_list";

const Communities = () => {
    const [communities, setCommunities] = useState([]); // Active communities
    const [communityList, setCommunityList] = useState([]); // Predefined options
    const [selectedCommunity, setSelectedCommunity] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchCommunities();
        fetchCommunityList();
    }, []);

    // Fetch available communities
    const fetchCommunities = async () => {
        try {
            const response = await axios.get(API_URL);
            setCommunities(response.data);
        } catch (error) {
            console.error("Error fetching communities:", error);
            setError("Failed to load communities.");
        } finally {
            setLoading(false);
        }
    };

    // Fetch predefined community options
    const fetchCommunityList = async () => {
        try {
            const response = await axios.get(COMMUNITY_LIST_URL);
            console.log("Community List Response:", response.data); // Debugging
            setCommunityList(response.data);
        } catch (error) {
            console.error("Error fetching community list:", error);
            setError("Failed to load community options.");
        }
    };

    // Handle creating a new community
    const handleCreateCommunity = async () => {
        if (!selectedCommunity) return;

        try {
            const response = await axios.post(API_URL, { name: selectedCommunity });
            setCommunities([...communities, response.data]);
            setSelectedCommunity(""); // Reset dropdown
        } catch (error) {
            console.error("Error creating community:", error);
            setError("Failed to create community.");
        }
    };

    return (
        <div className="community-container">
            <h2>Communities</h2>

            {error && <p className="error">{error}</p>}

            {/* Create Community Section */}
            <div className="create-community">
                <select
                    value={selectedCommunity}
                    onChange={(e) => setSelectedCommunity(e.target.value)}
                    style={{ display: "block", marginBottom: "10px", padding: "10px" }}
                >
                    <option value="">Select a Community</option>
                    {communityList.map((community) => (
                        <option key={community._id} value={community.name}>
                            {community.name}
                        </option>
                    ))}
                </select>

                <button
                    onClick={handleCreateCommunity}
                    disabled={!selectedCommunity}
                    className="create-community-btn"
                >
                    Create Community
                </button>
            </div>

            {/* List of Available Communities */}
            <ul>
                {loading ? (
                    <p>Loading communities...</p>
                ) : communities.length === 0 ? (
                    <p>No communities available. Create one above!</p>
                ) : (
                    communities.map((community) => (
                        <li key={community._id}>
                            {community.name} <button className="join-btn">Join</button>
                        </li>
                    ))
                )}
            </ul>
        </div>
    );
};

export default Communities;
