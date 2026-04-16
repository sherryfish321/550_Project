import React from 'react';

function buildEmbedUrl(query) {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=14&output=embed`;
}

function buildMapsUrl(query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export default function LocationMap({ query, title, subtitle }) {
  return (
    <div className="map-card">
      <iframe
        title={title}
        src={buildEmbedUrl(query)}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="map-card__content">
        <h3 className="map-card__title">{title}</h3>
        <p className="muted-text">{subtitle}</p>
        <div className="map-actions">
          <a className="link-button" href={buildMapsUrl(query)} target="_blank" rel="noreferrer">
            Open in Google Maps
          </a>
        </div>
      </div>
    </div>
  );
}
