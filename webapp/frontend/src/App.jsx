import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import SearchResultsPage from './pages/SearchResultsPage.jsx';
import RestaurantSearchPage from './pages/RestaurantSearchPage.jsx';
import BusinessDetailPage from './pages/BusinessDetailPage.jsx';
import UserProfilePage from './pages/UserProfilePage.jsx';
import UserSearchPage from './pages/UserSearchPage.jsx';
import InsightsPage from './pages/InsightsPage.jsx';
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
      setSignInError('Enter a user ID to sign in.');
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
      setSignInError(error.message || 'Unable to sign in with that user ID.');
    } finally {
      setSignInLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="site-header__inner">
          <Link className="brand-lockup" to="/">
            <span className="brand-mark">
              <span className="brand-mark__dot" />
              EatAtPenn
            </span>
            <small>Restaurant discovery for Philadelphia and beyond</small>
          </Link>
          <div className={`backend-indicator backend-indicator--${backendStatus.state}`}>
            <span className="backend-indicator__dot" />
            {backendStatus.label}
          </div>
          <div className="header-actions">
            {activeUser ? (
              <Link className="active-user-pill" to={`/users/${activeUser.user_id}`}>
                <span className="active-user-pill__label">Signed in as</span>
                <span>{activeUser.name}</span>
              </Link>
            ) : null}

            <nav className="top-nav">
              <Link to="/">Discover</Link>
              <Link to="/search">Search</Link>
              <Link to="/insights">Insights</Link>
              <Link to="/users">Profiles</Link>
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
                <div className="eyebrow eyebrow--muted">Account</div>
                <h2 className="sign-in-popover__title">Sign in with a user ID</h2>
                <form className="user-form" onSubmit={handleHeaderSignIn}>
                  <div className="input-shell">
                    <label htmlFor="header-sign-in-user-id">User ID</label>
                    <input
                      id="header-sign-in-user-id"
                      value={signInUserId}
                      onChange={(event) => setSignInUserId(event.target.value)}
                      placeholder="Enter a Yelp user ID"
                    />
                  </div>
                  <button className="btn btn-primary" type="submit" disabled={signInLoading}>
                    {signInLoading ? 'Signing in...' : 'Sign in'}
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
          <Route path="/users" element={<UserSearchPage onSignIn={applySignedInUser} />} />
          <Route path="/users/:userId" element={<UserProfilePage />} />
        </Routes>
      </main>
    </div>
  );
}
