import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchJson } from '../api.js';
import RestaurantCard from '../components/RestaurantCard.jsx';
import Loading from '../components/Loading.jsx';
import RestaurantMap from '../components/RestaurantMap.jsx';
import { getFeaturedRestaurants, getMapQueryForLocation } from '../mockData.js';

export default function HomePage() {
  const navigate = useNavigate();
  const [city, setCity] = useState('Philadelphia');
  const [state, setState] = useState('PA');
  const [takeout, setTakeout] = useState(true);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadFeatured() {
      try {
        const data = await fetchJson('/analytics/featured-restaurants?state=PA&limit=10');
        if (isMounted) {
          setFeatured(data);
          setUsingFallback(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          setError(err.message || 'Unable to load featured restaurants.');
          setFeatured(getFeaturedRestaurants('PA', 4));
          setUsingFallback(true);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadFeatured();

    return () => {
      isMounted = false;
    };
  }, []);

  const onSubmit = (e) => {
    e.preventDefault();
    navigate(`/search?city=${encodeURIComponent(city)}&state=${encodeURIComponent(state)}&takeout=${takeout}`);
  };

  return (
    <div>
      <section className="hero-card">
        <div>
          <span className="eyebrow">Map-first city dining</span>
          <h1 className="hero-title">Find restaurants that feel worth showing up for.</h1>
          <p className="hero-copy">
            Search by location, preview the neighborhood on a live map, and move from broad discovery to a
            restaurant detail page that feels curated instead of generic.
          </p>

          <form className="search-form" onSubmit={onSubmit}>
            <div className="input-shell">
              <label htmlFor="city">City</label>
              <input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
            </div>
            <div className="input-shell">
              <label htmlFor="state">State</label>
              <input id="state" value={state} onChange={(e) => setState(e.target.value)} placeholder="State" />
            </div>
            <label className="toggle-shell">
              <input type="checkbox" checked={takeout} onChange={(e) => setTakeout(e.target.checked)} />
              Takeout only
            </label>
            <button className="btn btn-primary" type="submit">Search area</button>
          </form>
        </div>

        <RestaurantMap
          restaurants={featured}
          title={`Preview ${getMapQueryForLocation(city, state)}`}
          subtitle="Click a point to inspect one of the featured Philadelphia restaurants."
        />
      </section>

      <section className="grid-two">
        <div className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Featured now</div>
              <h2 className="section-title">Professional picks with a strong point of view</h2>
              <p className="section-copy">
                Highlighting restaurants that look compelling right now, with room for API-backed rankings later.
              </p>
            </div>
          </div>

          {usingFallback ? (
            <div className="fallback-banner">
              Using polished demo content because the featured-restaurants API is currently unavailable.
            </div>
          ) : null}
          {error && !usingFallback ? <div className="error-banner">{error}</div> : null}
          {!loading && featured.length === 0 ? <div className="empty-state">No featured restaurants available right now.</div> : null}

          {loading ? <Loading /> : (
            <div className="results-stack">
              {featured.map((restaurant) => <RestaurantCard key={restaurant.business_id} restaurant={restaurant} />)}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
