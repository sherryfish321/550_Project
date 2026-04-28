import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { fetchJson } from '../api.js';
import RestaurantCard from '../components/RestaurantCard.jsx';
import Loading from '../components/Loading.jsx';
import RestaurantMap from '../components/RestaurantMap.jsx';

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

export default function SearchResultsPage() {
  const query = useQuery();
  const city = query.get('city')?.trim() || '';
  const state = query.get('state')?.trim() || '';
  const takeout = query.get('takeout') || 'true';

  const [restaurants, setRestaurants] = useState([]);
  const [quality, setQuality] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadResults() {
      setLoading(true);
      setError('');

      try {
        const searchParams = new URLSearchParams({
          takeout,
          limit: '10'
        });
        if (city) {
          searchParams.set('city', city);
        }
        if (state) {
          searchParams.set('state', state);
        }

        const requests = [
          fetchJson(`/businesses/search?${searchParams.toString()}`)
        ];

        if (state) {
          requests.push(
            fetchJson(`/businesses/filter?state=${encodeURIComponent(state)}&minStars=4&minReviews=50&isOpen=true&limit=10`)
          );
        }

        const [searchResults, qualityResults] = await Promise.allSettled(requests);

        if (!isMounted) {
          return;
        }

        setRestaurants(searchResults.status === 'fulfilled' ? searchResults.value : []);
        setQuality(qualityResults?.status === 'fulfilled' ? qualityResults.value : []);

        const errors = [searchResults, qualityResults]
          .filter(Boolean)
          .filter((result) => result.status === 'rejected')
          .map((result) => result.reason?.message || 'Unknown request error');

        if (errors.length > 0) {
          setError(errors.join(' '));
        } else {
          setError('');
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          setError(err.message || 'Unable to load search results.');
          setRestaurants([]);
          setQuality([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadResults();

    return () => {
      isMounted = false;
    };
  }, [city, state, takeout]);

  if (loading) return <Loading />;

  return (
    <div className="search-layout">
      <div>
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Search results</div>
              <h1 className="detail-title">{[city, state].filter(Boolean).join(', ') || 'Search results'}</h1>
              <p className="section-copy">
                Showing {takeout === 'true' ? 'takeout-ready restaurants' : 'all restaurants'} for this search, each with a few recent reviews.
              </p>
            </div>
            <div className="chip-row">
              <span className="chip">{restaurants.length} matches</span>
              <span className="chip">{state ? `${quality.length} top rated` : 'State filter not set'}</span>
              <span className={`chip ${takeout === 'true' ? 'chip--success' : ''}`}>
                {takeout === 'true' ? 'Takeout filtered' : 'All service styles'}
              </span>
            </div>
          </div>

          {error ? <div className="error-banner">{error}</div> : null}
          {restaurants.length === 0 ? <div className="empty-state">No restaurants matched this search.</div> : null}

          <div className="results-stack">
            {restaurants.map((restaurant) => (
              <RestaurantCard
                key={restaurant.business_id}
                restaurant={restaurant}
                showReviewsPreview
              />
            ))}
          </div>
        </section>
      </div>

      <div className="location-callout">
        <RestaurantMap
          restaurants={restaurants}
          title={`Map view for ${[city, state].filter(Boolean).join(', ')}`}
          subtitle="Click restaurant points to jump into a detail page or open the spot in Google Maps."
        />
        <div className="panel">
          <div className="eyebrow">Search summary</div>
          <h2 className="section-title">Area overview</h2>
          <p className="section-copy">
            Review the search area, compare the number of matches, and keep the map in view while narrowing options.
          </p>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Query city</div>
              <div className="metric-value">{city || 'Any'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">State</div>
              <div className="metric-value">{state || 'Any'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Mode</div>
              <div className="metric-value">{takeout === 'true' ? 'Takeout' : 'Mixed'}</div>
            </div>
          </div>
        </div>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Top rated</div>
              <h2 className="section-title">Highly rated restaurants</h2>
            </div>
          </div>

          {!state ? (
            <div className="empty-state">Add a state to unlock the highly rated comparison list.</div>
          ) : quality.length === 0 ? (
            <div className="empty-state">No highly rated restaurants matched this filter.</div>
          ) : null}

          <div className="results-stack">
            {quality.map((restaurant) => (
              <RestaurantCard key={`quality-${restaurant.business_id}`} restaurant={restaurant} compact />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
