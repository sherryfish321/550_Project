import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import GoogleRestaurantActions from './GoogleRestaurantActions.jsx';

function normalizeRestaurantPoint(restaurant) {
  const lat = Number.parseFloat(restaurant.lat);
  const lng = Number.parseFloat(restaurant.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  return {
    ...restaurant,
    lat,
    lng,
    stars: restaurant.stars ?? restaurant.business_stars ?? null
  };
}

function mapsLink(restaurant) {
  const query = [restaurant.name, restaurant.address, restaurant.city, restaurant.state].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function markerLabel(restaurant) {
  const score = typeof restaurant.stars === 'number' ? `★ ${restaurant.stars}` : '';
  return [restaurant.name, score].filter(Boolean).join(' • ');
}

export default function RestaurantMap({ restaurants, title, subtitle, selectedId, onSelect }) {
  const points = useMemo(
    () => restaurants.map(normalizeRestaurantPoint).filter(Boolean),
    [restaurants]
  );
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const [activeId, setActiveId] = useState(selectedId || points[0]?.business_id || null);

  useEffect(() => {
    if (selectedId) {
      setActiveId(selectedId);
      return;
    }

    if (points.length > 0 && !points.some((point) => point.business_id === activeId)) {
      setActiveId(points[0].business_id);
    }
  }, [selectedId, points, activeId]);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) {
      return undefined;
    }

    const initialCenter = points[0] ? [points[0].lat, points[0].lng] : [39.9526, -75.1652];
    const map = L.map(mapRef.current, {
      zoomControl: true,
      scrollWheelZoom: false
    }).setView(initialCenter, 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, [points]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) {
      return;
    }

    markersLayer.clearLayers();

    if (points.length === 0) {
      map.setView([39.9526, -75.1652], 12);
      return;
    }

    const bounds = [];

    points.forEach((restaurant) => {
      const isActive = restaurant.business_id === (activeId || selectedId);
      const marker = L.circleMarker([restaurant.lat, restaurant.lng], {
        radius: isActive ? 10 : 8,
        color: isActive ? '#011f5b' : '#990000',
        weight: 2,
        fillColor: isActive ? '#c1d7ff' : '#e8b6b6',
        fillOpacity: 0.95
      });

      marker.bindTooltip(markerLabel(restaurant), {
        direction: 'top',
        offset: [0, -10],
        permanent: true,
        opacity: 1,
        className: `restaurant-map__tag ${isActive ? 'restaurant-map__tag--active' : ''}`
      });
      marker.on('click', () => {
        setActiveId(restaurant.business_id);
        onSelect?.(restaurant);
      });
      marker.addTo(markersLayer);
      bounds.push([restaurant.lat, restaurant.lng]);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 15);
    } else {
      map.fitBounds(bounds, { padding: [32, 32] });
    }
  }, [points, activeId, selectedId, onSelect]);

  const activeRestaurant = points.find((point) => point.business_id === activeId) ?? points[0] ?? null;

  return (
    <div className="map-card restaurant-map">
      <div className="restaurant-map__canvas" ref={mapRef} />

      <div className="map-card__content">
        <h3 className="map-card__title">{title}</h3>
        <p className="muted-text">{subtitle}</p>

        {activeRestaurant ? (
          <div className="restaurant-map__detail">
            <div className="chip-row">
              <span className="chip">{activeRestaurant.neighborhood || `${activeRestaurant.city}, ${activeRestaurant.state}`}</span>
              <span className="chip">★ {activeRestaurant.stars}</span>
            </div>
            <h4>{activeRestaurant.name}</h4>
            <p className="muted-text">
              {[activeRestaurant.address, activeRestaurant.city, activeRestaurant.state].filter(Boolean).join(', ')}
            </p>
            <div className="split-actions">
              <Link className="btn btn-primary" to={`/businesses/${activeRestaurant.business_id}`} target="_self">
                Open restaurant
              </Link>
              <a className="btn btn-secondary" href={mapsLink(activeRestaurant)} rel="noreferrer">
                Open in Google Maps
              </a>
            </div>
            <GoogleRestaurantActions restaurant={activeRestaurant} compact />
          </div>
        ) : (
          <div className="empty-state">No mappable restaurants available for this view.</div>
        )}
      </div>
    </div>
  );
}
