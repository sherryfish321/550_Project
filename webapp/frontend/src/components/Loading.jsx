import React from 'react';

export default function Loading() {
  return (
    <div className="loading-card">
      <span className="loading-dot" />
      <div>
        <strong>Loading the next view</strong>
        <p className="muted-text">Pulling restaurants, reviews, and map context.</p>
      </div>
    </div>
  );
}
