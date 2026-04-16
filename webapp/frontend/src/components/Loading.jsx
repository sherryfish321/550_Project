import React from 'react';

export default function Loading() {
  return (
    <div className="loading-card">
      <span className="loading-dot" />
      <div>
        <strong>Loading</strong>
        <p className="muted-text">Fetching restaurants, reviews, and map data.</p>
      </div>
    </div>
  );
}
