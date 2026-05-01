import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import SearchResultsPage from './pages/SearchResultsPage.jsx';
import RestaurantSearchPage from './pages/RestaurantSearchPage.jsx';
import BusinessDetailPage from './pages/BusinessDetailPage.jsx';
import UserProfilePage from './pages/UserProfilePage.jsx';
import UserSearchPage from './pages/UserSearchPage.jsx';
import UserReviewsPage from './pages/UserReviewsPage.jsx';
import InsightsPage from './pages/InsightsPage.jsx';
import FoodJournalPage from './pages/FoodJournalPage.jsx';
import { getCityCenters } from './mockData.js';
import { fetchJson } from './api.js';

const ACTIVE_USER_STORAGE_KEY = 'eatatpenn-active-user';

function getNearestCity(latitude, longitude) {
  const cityCenters = getCityCenters();
  let bestMatch = cityCenters[0];
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const city of cityCenters) {
    const distance = Math.hypot(latitude - city.lat, longitude - city.lng);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestMatch = city;
    }
  }

  return bestMatch;
}

export default function App() {
  const navigate = useNavigate();
  const [activeUser, setActiveUser] = useState(null);
  const [signInUserId, setSignInUserId] = useState('');
  const [signInOpen, setSignInOpen] = useState(false);
  const [signInLoading, setSignInLoading] = useState(false);
  const [signInError, setSignInError] = useState('');
  const [backendStatus, setBackendStatus] = useState({
    state: 'checking',
    label: 'Checking backend...'
  });
  const [exploreLocation, setExploreLocation] = useState({
    city: 'Philadelphia',
    state: 'PA',
    label: 'Philadelphia'
  });

  function applySignedInUser(user) {
    setActiveUser(user);
    setSignInUserId(user?.user_id || '');
    setSignInError('');

    if (user) {
      window.localStorage.setItem(ACTIVE_USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function checkBackendHealth() {
      try {
        await fetchJson('/health/db');
        if (isMounted) {
          setBackendStatus({
            state: 'connected',
            label: 'Backend connected'
          });
        }
      } catch (error) {
        console.error(error);
        if (isMounted) {
          setBackendStatus({
            state: 'disconnected',
            label: 'Backend disconnected'
          });
        }
      }
    }

    async function loadInitialUser() {
      const storedRaw = window.localStorage.getItem(ACTIVE_USER_STORAGE_KEY);

      if (storedRaw) {
        try {
          const storedUser = JSON.parse(storedRaw);
          const refreshedUser = await fetchJson(`/users/${storedUser.user_id}`);
          if (isMounted) {
            applySignedInUser(refreshedUser);
          }
          return;
        } catch (error) {
          console.error(error);
          window.localStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
        }
      }

      try {
        const user = await fetchJson('/users/default');
        if (isMounted) {
          applySignedInUser(user);
        }
      } catch (error) {
        console.error(error);
      }
    }

    checkBackendHealth();
    loadInitialUser();
    const intervalId = window.setInterval(checkBackendHealth, 10000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const nearest = getNearestCity(position.coords.latitude, position.coords.longitude);

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${position.coords.latitude}&lon=${position.coords.longitude}`
          );
          const data = await response.json();
          const city =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            nearest.city;
          const state = data.address?.state_code || nearest.state;

          setExploreLocation({
            city,
            state,
            label: city
          });
        } catch (_error) {
          setExploreLocation({
            city: nearest.city,
            state: nearest.state,
            label: nearest.city
          });
        }
      },
      () => {
        setExploreLocation({
          city: 'Philadelphia',
          state: 'PA',
          label: 'Philadelphia'
        });
      }
    );
  }, []);

  async function handleHeaderSignIn(event) {
    event.preventDefault();

    const trimmedId = signInUserId.trim();
    if (!trimmedId) {
      setSignInError('Enter a reviewer ID to load a profile.');
      return;
    }

    setSignInLoading(true);
    setSignInError('');

    try {
      const user = await fetchJson(`/users/${encodeURIComponent(trimmedId)}`);
      applySignedInUser(user);
      setSignInOpen(false);
      navigate(`/users/${user.user_id}`);
    } catch (error) {
      setSignInError(error.message || 'Unable to load that reviewer.');
    } finally {
      setSignInLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="site-header__inner">
          <div className="brand-column">
            <Link className="brand-lockup" to="/">
              <span className="brand-mark">
                <span className="brand-mark__dot" />
                EatAtPenn
              </span>
              <small>Restaurant discovery for Philadelphia and beyond</small>
            </Link>
            {activeUser ? (
              <Link className="reviewer-inline-pill" to={`/users/${activeUser.user_id}`}>
                <span className="reviewer-inline-pill__label">Reviewer</span>
                <span>{activeUser.name}</span>
              </Link>
            ) : null}
          </div>
          <div className={`backend-indicator backend-indicator--${backendStatus.state}`}>
            <span className="backend-indicator__dot" />
            {backendStatus.label}
          </div>
          <div className="header-actions">
            <nav className="top-nav">
              <Link to="/">Discover</Link>
              <Link to="/search">Search</Link>
              <Link to="/insights">Insights</Link>
              <Link to={activeUser ? `/users/${activeUser.user_id}` : '/users'}>Profile</Link>
              <Link
                className="top-nav__cta"
                to={`/search/area?city=${encodeURIComponent(exploreLocation.city)}&state=${encodeURIComponent(exploreLocation.state)}&takeout=true`}
              >
                Explore {exploreLocation.label}
              </Link>
              <button
                className="btn btn-secondary top-nav__button"
                type="button"
                onClick={() => {
                  setSignInError('');
                  setSignInUserId(activeUser?.user_id || '');
                  setSignInOpen((current) => !current);
                }}
              >
                Sign in
              </button>
            </nav>

            {signInOpen ? (
              <div className="sign-in-popover">
                <div className="eyebrow eyebrow--muted">Reviewer mode</div>
                <h2 className="sign-in-popover__title">Load a reviewer by user ID</h2>
                <form className="user-form" onSubmit={handleHeaderSignIn}>
                  <div className="input-shell">
                    <label htmlFor="header-sign-in-user-id">User ID</label>
                    <input
                      id="header-sign-in-user-id"
                      value={signInUserId}
                      onChange={(event) => setSignInUserId(event.target.value)}
                      placeholder="Enter a Yelp reviewer ID"
                    />
                  </div>
                  <button className="btn btn-primary" type="submit" disabled={signInLoading}>
                    {signInLoading ? 'Loading...' : 'Load reviewer'}
                  </button>
                </form>
                {signInError ? <div className="error-banner">{signInError}</div> : null}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="page-shell">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<RestaurantSearchPage />} />
          <Route path="/search/area" element={<SearchResultsPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/businesses/:businessId" element={<BusinessDetailPage />} />
          <Route
            path="/users"
            element={
              activeUser
                ? <Navigate to={`/users/${activeUser.user_id}`} replace />
                : <UserSearchPage onSignIn={applySignedInUser} />
            }
          />
          <Route path="/users/:userId" element={<UserProfilePage />} />
          <Route path="/users/:userId/reviews" element={<UserReviewsPage />} />
          <Route path="/users/:userId/journal" element={<FoodJournalPage />} />
        </Routes>
      </main>
    </div>
  );
}
