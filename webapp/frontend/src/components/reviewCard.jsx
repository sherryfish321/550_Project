import React from 'react';

export default function ReviewCard({ review }) {
  return (
    <article className="review-card">
      <div className="review-card__header">
        <div>
          <div className="review-card__name">{review.name}</div>
          <div className="muted-text">★ {review.stars} • Useful {review.useful}</div>
        </div>
        <div className="muted-text">{review.review_date}</div>
      </div>
      <p>{review.text}</p>
    </article>
  );
}
