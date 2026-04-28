import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchJson } from '../api.js';
import RestaurantCard from '../components/RestaurantCard.jsx';
import Loading from '../components/Loading.jsx';
import RestaurantMap from '../components/RestaurantMap.jsx';

export default function HomePage() {
  const navigate = useNavigate();
  const [city, setCity] = useState('Philadelphia');
  const [state, setState] = useState('PA');
  const [restaurantName, setRestaurantName] = useState('');
  const [takeout, setTakeout] = useState(true);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadFeatured() {
      try {
        const data = await fetchJson('/analytics/featured-restaurants?state=PA&limit=10');
        if (isMounted) {
          setFeatured(data);
          setError('');
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          setError(err.message || 'Unable to load featured restaurants.');
          setFeatured([]);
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
    const params = new URLSearchParams();
    if (city.trim()) {
      params.set('city', city.trim());
    }
    if (state.trim()) {
      params.set('state', state.trim());
    }
    params.set('takeout', String(takeout));
    navigate(`/search/area?${params.toString()}`);
  };

  const onNameSearch = (e) => {
    e.preventDefault();
    const trimmedName = restaurantName.trim();
    if (!trimmedName) {
      return;
    }
    navigate(`/search?name=${encodeURIComponent(trimmedName)}`);
  };

  return (
    <div>
      <section className="hero-card">
        <div>
          <span className="eyebrow">Discover restaurants</span>
          <h1 className="hero-title">Find restaurants worth your time.</h1>
          <p className="hero-copy">
            Search by location, explore the map, and move from discovery to detailed restaurant pages with clear,
            reliable context.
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

          <form className="hero-name-search-row" onSubmit={onNameSearch}>
            <div className="input-shell">
              <label htmlFor="restaurant-name-search">Restaurant name</label>
              <input
                id="restaurant-name-search"
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                placeholder="Search for a restaurant by name"
              />
            </div>
            <button className="btn btn-secondary" type="submit" disabled={!restaurantName.trim()}>
              Search by name
            </button>
          </form>
        </div>

        <RestaurantMap
          restaurants={featured}
          title={`Preview ${[city, state].filter(Boolean).join(', ')}`}
          subtitle="Select a location on the map to review one of the featured restaurants in this area."
        />
      </section>

      <section className="featured-band">
        <div className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Featured now</div>
              <h2 className="section-title section-title--compact">Featured in Philadelphia</h2>
              <p className="section-copy">
                A selection of standout restaurants based on current availability and quality signals.
              </p>
            </div>
          </div>

          {error ? <div className="error-banner">{error}</div> : null}
          {!loading && featured.length === 0 ? <div className="empty-state">No featured restaurants available right now.</div> : null}

          {loading ? <Loading /> : (
            <div className="featured-row">
              {featured.map((restaurant) => (
                <RestaurantCard key={restaurant.business_id} restaurant={restaurant} compact />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
