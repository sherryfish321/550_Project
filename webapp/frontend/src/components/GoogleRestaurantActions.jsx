import React, { useMemo, useState } from 'react';
import { fetchJson } from '../api.js';
import { buildFallbackMapsUrl } from '../googleLinks.js';

export default function GoogleRestaurantActions({ restaurant, compact = false }) {
  const [loadingReview, setLoadingReview] = useState(false);
  const [error, setError] = useState('');
  const fallbackMapsUrl = useMemo(() => buildFallbackMapsUrl(restaurant), [restaurant]);

  async function handleWriteReview() {
    setLoadingReview(true);
    setError('');

    try {
      const links = await fetchJson(`/businesses/${restaurant.business_id}/google-links`);
      const nextUrl = links.googleReviewUrl || links.googleMapsUrl || fallbackMapsUrl;
      window.open(nextUrl, '_self', 'noopener');
    } catch (err) {
      console.error(err);
      setError('Could not open Google review link right now.');
    } finally {
      setLoadingReview(false);
    }
  }

  return (
    <div className={`google-actions ${compact ? 'google-actions--compact' : ''}`}>
      <a className="btn btn-secondary" href={fallbackMapsUrl}>
        Google Maps
      </a>
      <button className="btn btn-secondary" type="button" onClick={handleWriteReview} disabled={loadingReview}>
        {loadingReview ? 'Opening...' : 'Write Google review'}
      </button>
      {error ? <div className="google-actions__error">{error}</div> : null}
    </div>
  );
}
