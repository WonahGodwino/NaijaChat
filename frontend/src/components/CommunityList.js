import React from "react";

const CommunityList = ({ communities }) => {
    return (
        <div className="community-list">
            <h3>Available Communities</h3>

            {communities.length === 0 ? (
                <p>No communities available. Create one above!</p>
            ) : (
                <ul>
                    {communities.map((community) => (
                        <li key={community._id}>
                            {community.name} ({community.interest}) 
                            <button className="join-btn">Join</button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default CommunityList;
