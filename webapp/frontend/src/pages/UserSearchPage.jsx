import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchJson } from '../api.js';

export default function UserSearchPage({ onSignIn }) {
  const navigate = useNavigate();
  const [searchId, setSearchId] = useState('');
  const [searchPreview, setSearchPreview] = useState(null);
  const [searchError, setSearchError] = useState('');
  const [loadingSearch, setLoadingSearch] = useState(false);

  async function handleSearchSubmit(event) {
    event.preventDefault();

    const trimmedId = searchId.trim();
    if (!trimmedId) {
      setSearchError('Enter a reviewer ID to look up a profile.');
      setSearchPreview(null);
      return;
    }

    setLoadingSearch(true);
    setSearchError('');

    try {
      const user = await fetchJson(`/users/${encodeURIComponent(trimmedId)}`);
      setSearchPreview(user);
    } catch (error) {
      setSearchPreview(null);
      setSearchError(error.message || 'Unable to find that user.');
    } finally {
      setLoadingSearch(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <div className="eyebrow">Profiles</div>
          <h1 className="detail-title">Search for a reviewer profile</h1>
          <p className="section-copy">
            Use a reviewer ID to jump directly into that reviewer&apos;s profile page.
          </p>
        </div>
      </div>

      <form className="user-form" onSubmit={handleSearchSubmit}>
        <div className="input-shell">
          <label htmlFor="search-user-id">User ID</label>
          <input
            id="search-user-id"
            value={searchId}
            onChange={(event) => setSearchId(event.target.value)}
            placeholder="Enter a Yelp reviewer ID"
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={loadingSearch}>
          {loadingSearch ? 'Searching...' : 'Search reviewer'}
        </button>
      </form>

      {searchError ? <div className="error-banner">{searchError}</div> : null}

      {searchPreview ? (
        <div className="user-preview-card">
          <div className="restaurant-card__top">
            <div>
              <div className="eyebrow eyebrow--muted">Profile match</div>
              <h2 className="section-title" style={{ marginTop: '12px' }}>{searchPreview.name}</h2>
              <p className="muted-text">{searchPreview.user_id}</p>
            </div>
            <div className="restaurant-card__score">{searchPreview.review_count ?? 0} reviews</div>
          </div>

          <div className="chip-row" style={{ marginTop: '18px' }}>
            <span className="chip">Average stars: {Number(searchPreview.average_stars ?? 0).toFixed(2)}</span>
          </div>

          <div className="split-actions">
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => navigate(`/users/${searchPreview.user_id}`)}
            >
              Open profile
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => {
                onSignIn(searchPreview);
                navigate(`/users/${searchPreview.user_id}`);
              }}
            >
              Load this profile
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
