import React, { useState } from 'react';
import { fetchJson } from '../api.js';
import RestaurantCard from '../components/RestaurantCard.jsx';
import Loading from '../components/Loading.jsx';

export default function RestaurantSearchPage() {
  const [name, setName] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Enter a restaurant name to search.');
      setResults([]);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await fetchJson(`/businesses/search-by-name?name=${encodeURIComponent(trimmedName)}&limit=20`);
      setResults(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Unable to search restaurants by name.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="search-layout">
      <div>
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Restaurant search</div>
              <h1 className="detail-title">Search restaurants by name</h1>
              <p className="section-copy">
                Look up a restaurant directly by name and open the detail page from the results.
              </p>
            </div>
          </div>

          <form className="user-form" onSubmit={handleSubmit}>
            <div className="input-shell">
              <label htmlFor="restaurant-name-search">Restaurant name</label>
              <input
                id="restaurant-name-search"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Search by restaurant name"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Searching...' : 'Search restaurants'}
            </button>
          </form>

          {error ? <div className="error-banner">{error}</div> : null}
          {!loading && results.length === 0 ? (
            <div className="empty-state">Search for a restaurant name to see matches here.</div>
          ) : null}
          {loading ? <Loading /> : null}

          <div className="results-stack">
            {results.map((restaurant) => (
              <RestaurantCard key={restaurant.business_id} restaurant={restaurant} />
            ))}
          </div>
        </section>
      </div>

      <div className="location-callout">
        <section className="panel">
          <div className="eyebrow eyebrow--muted">Tips</div>
          <h2 className="section-title" style={{ marginTop: '14px' }}>Best results</h2>
          <p className="section-copy">
            Try a full restaurant name first. Partial names work too, and exact matches are ranked above broader matches.
          </p>
        </section>
      </div>
    </div>
  );
}
