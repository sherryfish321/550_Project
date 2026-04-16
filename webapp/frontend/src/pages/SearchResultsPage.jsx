import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { fetchJson } from '../api.js';
import RestaurantCard from '../components/RestaurantCard.jsx';
import Loading from '../components/Loading.jsx';
import RestaurantMap from '../components/RestaurantMap.jsx';
import { getMapQueryForLocation, getQualityRestaurants, searchRestaurants } from '../mockData.js';

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

export default function SearchResultsPage() {
  const query = useQuery();
  const city = query.get('city') || 'Philadelphia';
  const state = query.get('state') || 'PA';
  const takeout = query.get('takeout') || 'true';

  const [restaurants, setRestaurants] = useState([]);
  const [quality, setQuality] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadResults() {
      setLoading(true);
      setError('');

      try {
        const [searchResults, qualityResults] = await Promise.allSettled([
          fetchJson(`/businesses/search?city=${encodeURIComponent(city)}&state=${encodeURIComponent(state)}&takeout=${takeout}&limit=20`),
          fetchJson(`/businesses/filter?state=${encodeURIComponent(state)}&minStars=4&minReviews=50&isOpen=true&limit=20`)
        ]);

        if (!isMounted) {
          return;
        }

        if (searchResults.status === 'fulfilled') {
          setRestaurants(searchResults.value);
        } else {
          setRestaurants(searchRestaurants({ city, state, takeout, limit: 20 }));
        }

        if (qualityResults.status === 'fulfilled') {
          setQuality(qualityResults.value);
        } else {
          setQuality(getQualityRestaurants({ state, minStars: 4, minReviews: 50, isOpen: true, limit: 20 }));
        }

        const errors = [searchResults, qualityResults]
          .filter((result) => result.status === 'rejected')
          .map((result) => result.reason?.message || 'Unknown request error');

        if (errors.length > 0) {
          setError(errors.join(' '));
          setUsingFallback(true);
        } else {
          setUsingFallback(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          setError(err.message || 'Unable to load search results.');
          setRestaurants(searchRestaurants({ city, state, takeout, limit: 20 }));
          setQuality(getQualityRestaurants({ state, minStars: 4, minReviews: 50, isOpen: true, limit: 20 }));
          setUsingFallback(true);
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
              <h1 className="detail-title">{city}, {state}</h1>
              <p className="section-copy">
                Showing {takeout === 'true' ? 'takeout-ready restaurants' : 'all restaurants'} for this search area.
              </p>
            </div>
            <div className="chip-row">
              <span className="chip">{restaurants.length} matches</span>
              <span className="chip">{quality.length} top rated</span>
              <span className={`chip ${takeout === 'true' ? 'chip--success' : ''}`}>
                {takeout === 'true' ? 'Takeout filtered' : 'All service styles'}
              </span>
            </div>
          </div>

          {usingFallback ? (
            <div className="fallback-banner">
              Some results are currently powered by demo data while live search services are unavailable.
            </div>
          ) : null}
          {error && !usingFallback ? <div className="error-banner">{error}</div> : null}

          {!error && restaurants.length === 0 ? <div className="empty-state">No restaurants matched this search.</div> : null}

          <div className="results-stack">
            {restaurants.map((restaurant) => <RestaurantCard key={restaurant.business_id} restaurant={restaurant} />)}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Top rated</div>
              <h2 className="section-title">Highly rated restaurants</h2>
            </div>
          </div>

          {!error && quality.length === 0 ? (
            <div className="empty-state">No highly rated restaurants matched this filter.</div>
          ) : null}

          <div className="results-stack">
            {quality.map((restaurant) => (
              <RestaurantCard key={`quality-${restaurant.business_id}`} restaurant={restaurant} />
            ))}
          </div>
        </section>
      </div>

      <div className="location-callout">
        <RestaurantMap
          restaurants={restaurants}
          title={`Map view for ${getMapQueryForLocation(city, state)}`}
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
              <div className="metric-value">{city}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">State</div>
              <div className="metric-value">{state}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Mode</div>
              <div className="metric-value">{takeout === 'true' ? 'Takeout' : 'Mixed'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
