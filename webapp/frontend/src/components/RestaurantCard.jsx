import React from 'react';
import { Link } from 'react-router-dom';
import GoogleRestaurantActions from './GoogleRestaurantActions.jsx';

export default function RestaurantCard({ restaurant, compact = false, showReviewsPreview = false }) {
  return (
    <article className={`restaurant-card ${compact ? 'restaurant-card--compact' : ''}`}>
      <div className="restaurant-card__top">
        <div>
          <div className="eyebrow">{restaurant.neighborhood || `${restaurant.city}, ${restaurant.state}`}</div>
          <h3>
            <Link className="restaurant-card__link" to={`/businesses/${restaurant.business_id}`} target="_self">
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

      <GoogleRestaurantActions restaurant={restaurant} compact />

      {showReviewsPreview && restaurant.reviews_preview?.length ? (
        <div className="review-preview-stack">
          {restaurant.reviews_preview.map((review) => (
            <div className="review-preview-card" key={review.review_id}>
              <div className="review-preview-card__header">
                <strong>{review.name}</strong>
                <span className="muted-text">★ {review.stars}</span>
              </div>
              <p>{review.text}</p>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}
