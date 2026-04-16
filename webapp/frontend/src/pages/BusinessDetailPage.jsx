import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchJson } from '../api.js';
import RestaurantCard from '../components/RestaurantCard.jsx';
import ReviewCard from '../components/ReviewCard.jsx';
import Loading from '../components/Loading.jsx';
import RestaurantMap from '../components/RestaurantMap.jsx';
import { getBusinessById, getBusinessReviews, getMapQueryForRestaurant, getRecommendations } from '../mockData.js';

export default function BusinessDetailPage() {
  const { businessId } = useParams();
  const [business, setBusiness] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadBusinessPage() {
      try {
        const [businessData, reviewData, recommendationData] = await Promise.allSettled([
          fetchJson(`/businesses/${businessId}`),
          fetchJson(`/businesses/${businessId}/reviews?limit=20`),
          fetchJson(`/businesses/${businessId}/recommendations?limit=15`)
        ]);

        if (!isMounted) {
          return;
        }

        const fallbackBusiness = getBusinessById(businessId);
        setBusiness(businessData.status === 'fulfilled' ? businessData.value : fallbackBusiness);
        setReviews(reviewData.status === 'fulfilled' ? reviewData.value : getBusinessReviews(businessId, 20));
        setRecommendations(
          recommendationData.status === 'fulfilled' ? recommendationData.value : getRecommendations(businessId, 15)
        );

        if ([businessData, reviewData, recommendationData].some((result) => result.status === 'rejected')) {
          setUsingFallback(true);
          setError('Showing demo content for one or more sections because the live detail endpoints are unavailable.');
        } else {
          setUsingFallback(false);
          setError('');
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          setBusiness(getBusinessById(businessId));
          setReviews(getBusinessReviews(businessId, 20));
          setRecommendations(getRecommendations(businessId, 15));
          setUsingFallback(true);
          setError(err.message || 'Unable to load business details.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadBusinessPage();

    return () => {
      isMounted = false;
    };
  }, [businessId]);

  if (loading) return <Loading />;
  if (!business) return <p>Business not found.</p>;

  return (
    <div className="detail-grid">
      <div>
        <section className="panel">
          <div className="eyebrow">{business.neighborhood || `${business.city}, ${business.state}`}</div>
          <h1 className="detail-title" style={{ marginTop: '12px' }}>{business.name}</h1>
          <p className="section-copy">
            {[business.address, business.city, business.state].filter(Boolean).join(', ')}
          </p>
          {usingFallback ? <div className="fallback-banner">{error}</div> : null}

          <div className="detail-metrics" style={{ marginTop: '20px' }}>
            <div className="metric-card">
              <div className="metric-label">House rating</div>
              <div className="metric-value">★ {business.business_stars ?? business.stars}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Review volume</div>
              <div className="metric-value">{business.review_count}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Average review</div>
              <div className="metric-value">{business.avg_review_stars ?? business.stars}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Useful votes avg</div>
              <div className="metric-value">{business.avg_review_useful ?? 0}</div>
            </div>
          </div>

          <div className="chip-row" style={{ marginTop: '18px' }}>
            <span className="chip">{business.vibe || 'Neighborhood favorite'}</span>
            <span className={`chip ${business.restaurants_takeout ? 'chip--success' : 'chip--warning'}`}>
              {business.restaurants_takeout ? 'Takeout available' : 'Mostly dine-in'}
            </span>
            <span className={`chip ${business.is_open ? 'chip--success' : 'chip--warning'}`}>
              {business.is_open ? 'Open now' : 'Closed now'}
            </span>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Guest sentiment</div>
              <h2 className="section-title">Recent reviews</h2>
            </div>
          </div>
          <div className="reviews-stack">
            {reviews.map((review) => <ReviewCard key={review.review_id} review={review} />)}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Nearby fit</div>
              <h2 className="section-title">Recommended alternatives</h2>
            </div>
          </div>
          <div className="results-stack">
            {recommendations.map((restaurant) => (
              <RestaurantCard key={restaurant.business_id} restaurant={restaurant} />
            ))}
          </div>
        </section>
      </div>

      <div className="location-callout">
        <RestaurantMap
          restaurants={[business, ...recommendations]}
          selectedId={business.business_id}
          title={`Locate ${business.name}`}
          subtitle="Click the main restaurant or a nearby recommendation to navigate between places."
        />
        <div className="panel">
          <div className="eyebrow">Visit profile</div>
          <h2 className="section-title">At-a-glance fit</h2>
          <p className="section-copy">
            A stronger business page combines performance data, map context, and editorial cues so the restaurant has
            a real sense of place instead of reading like a spreadsheet row.
          </p>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Price band</div>
              <div className="metric-value">{business.price_band || '$$'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Neighborhood</div>
              <div className="metric-value">{business.neighborhood || business.city}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
