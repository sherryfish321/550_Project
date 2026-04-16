import React from 'react';
import { Link } from 'react-router-dom';

export default function RestaurantCard({ restaurant }) {
  return (
    <article className="restaurant-card">
      <div className="restaurant-card__top">
        <div>
          <div className="eyebrow">{restaurant.neighborhood || `${restaurant.city}, ${restaurant.state}`}</div>
          <h3>
            <Link className="restaurant-card__link" to={`/businesses/${restaurant.business_id}`}>
              {restaurant.name}
            </Link>
          </h3>
          <p className="muted-text">
            {[restaurant.address, restaurant.city, restaurant.state].filter(Boolean).join(', ')}
          </p>
        </div>
        <div className="restaurant-card__score">
          <div>{restaurant.price_band || '$$'}</div>
          <div>★ {restaurant.stars}</div>
        </div>
      </div>

      <div className="restaurant-meta">
        <span className="chip">{restaurant.review_count} reviews</span>
        <span className={`chip ${restaurant.restaurants_takeout ? 'chip--success' : 'chip--warning'}`}>
          {restaurant.restaurants_takeout ? 'Takeout ready' : 'Dine-in focus'}
        </span>
        <span className={`chip ${restaurant.is_open ? 'chip--success' : 'chip--warning'}`}>
          {restaurant.is_open ? 'Open now' : 'Currently closed'}
        </span>
        {restaurant.vibe ? <span className="chip">{restaurant.vibe}</span> : null}
      </div>
    </article>
  );
}
