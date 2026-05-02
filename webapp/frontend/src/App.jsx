import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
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
import {
  API_BASE,
  fetchJson,
  getOptimizationsEnabled,
  getOptimizationReportsSnapshot,
  getQueryTimingSnapshot,
  refreshOptimizationReports,
  setOptimizationsEnabled,
  subscribeToOptimizationMode,
  subscribeToOptimizationReports,
  subscribeToQueryTiming
} from './api.js';

const ACTIVE_USER_STORAGE_KEY = 'eatatpenn-active-user';
const GOOGLE_SESSION_STORAGE_KEY = 'eatatpenn-google-session';
const QUERY_OPTIMIZATIONS_STORAGE_KEY = 'eatatpenn-query-optimizations-enabled';
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function formatDuration(durationMs) {
  if (durationMs < 1000) {
    return `${Math.round(durationMs)} ms`;
  }

  if (durationMs < 10000) {
    return `${(durationMs / 1000).toFixed(2)} s`;
  }

  return `${(durationMs / 1000).toFixed(1)} s`;
}

function formatQueryPath(path) {
  return path.replace(/\?.*/, '');
}

function formatCapturedTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit'
  });
}

function QueryTimerBadge() {
  const [timing, setTiming] = useState(() => getQueryTimingSnapshot());
  const [now, setNow] = useState(() => performance.now());
  const activeRequest = timing.activeRequests[0] ?? null;

  useEffect(() => subscribeToQueryTiming(setTiming), []);

  useEffect(() => {
    if (!activeRequest) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setNow(performance.now());
    }, 100);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [activeRequest]);

  const badgeClassName = activeRequest
    ? 'query-timer query-timer--live'
    : timing.lastTrackedQuery
      ? `query-timer query-timer--${timing.lastTrackedQuery.status}`
      : 'query-timer';

  return (
    <div className={badgeClassName}>
      <div className="query-timer__eyebrow">Query timer</div>
      <div className="query-timer__mode">{getOptimizationsEnabled() ? 'Optimizations on' : 'Optimizations off'}</div>
      {activeRequest ? (
        <>
          <div className="query-timer__value">{formatDuration(now - activeRequest.startedAt)}</div>
          <div className="query-timer__meta">
            Running {formatQueryPath(activeRequest.path)}
            {timing.activeRequests.length > 1 ? ` +${timing.activeRequests.length - 1} more` : ''}
          </div>
        </>
      ) : timing.lastTrackedQuery ? (
        <>
          <div className="query-timer__value">{formatDuration(timing.lastTrackedQuery.durationMs)}</div>
          <div className="query-timer__meta">
            Last {timing.lastTrackedQuery.status === 'success' ? 'completed' : 'failed'} query {formatQueryPath(timing.lastTrackedQuery.path)}
          </div>
        </>
      ) : (
        <>
          <div className="query-timer__value">Waiting</div>
          <div className="query-timer__meta">Run a search to start timing backend queries.</div>
        </>
      )}
    </div>
  );
}

function FromTeamPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [reports, setReports] = useState(() => getOptimizationReportsSnapshot());
  const latestReport = reports[0] ?? null;

  useEffect(() => subscribeToOptimizationReports(setReports), []);
  useEffect(() => {
    refreshOptimizationReports();
  }, []);

  return (
    <div className={`team-panel ${isOpen ? 'team-panel--open' : ''}`}>
      {isOpen ? (
        <section className="team-panel__sheet" aria-label="From the team">
          <div className="team-panel__header">
            <div>
              <div className="eyebrow eyebrow--muted">From the team</div>
              <h2 className="team-panel__title">Query optimization notes</h2>
            </div>
            <button className="team-panel__icon-button" type="button" onClick={() => setIsOpen(false)} aria-label="Minimize From the team">
              -
            </button>
          </div>

          <p className="team-panel__copy">
            When a query runs, we summarize which planner features showed up in the optimized path or what was intentionally disabled in comparison mode.
          </p>

          {reports.length === 0 ? (
            <div className="team-panel__empty">
              Run a search or open an insight page and the latest planner notes will appear here.
            </div>
          ) : (
            <div className="team-panel__report-list">
              {reports.map((report, index) => (
                <article className="team-panel__report" key={`${report.path}-${report.capturedAt}-${index}`}>
                  <div className="team-panel__report-topline">
                    <div className="team-panel__report-path">{formatQueryPath(report.path)}</div>
                    <span className={`team-panel__pill team-panel__pill--${report.mode}`}>
                      {report.mode === 'enabled' ? 'Optimized' : 'Comparison'}
                    </span>
                  </div>
                  <div className="team-panel__report-meta">
                    <span>{formatCapturedTime(report.capturedAt)}</span>
                    {report.durationMs ? <span>{formatDuration(report.durationMs)}</span> : null}
                    <span>{report.status === 'success' ? 'Completed' : 'Failed'}</span>
                  </div>
                  <div className="team-panel__report-summary">{report.summary}</div>
                  <div className="team-panel__detail-list">
                    {report.details.map((detail, detailIndex) => (
                      <div className="team-panel__detail" key={`${report.capturedAt}-detail-${detailIndex}`}>
                        {detail}
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <button className="team-panel__launcher" type="button" onClick={() => setIsOpen(true)}>
          <span className="team-panel__launcher-eyebrow">From the team</span>
          <span className="team-panel__launcher-title">Planner notes</span>
          <span className="team-panel__launcher-copy">
            {latestReport
              ? `${latestReport.mode === 'enabled' ? 'Latest optimized query ready' : 'Comparison notes ready'}`
              : 'Open to see query optimization details'}
          </span>
        </button>
      )}
    </div>
  );
}

function GoogleSignInPanel({ googleIdentityReady, googleUser, onGoogleSignIn, onGoogleSignOut }) {
  const [error, setError] = useState('');
  const buttonContainerRef = React.useRef(null);
  const googleLoginUri = `${API_BASE}/auth/google/redirect`;

  useEffect(() => {
    if (googleUser || !googleIdentityReady || !GOOGLE_CLIENT_ID || !window.google?.accounts?.id || !buttonContainerRef.current) {
      return;
    }

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      ux_mode: 'redirect',
      login_uri: googleLoginUri
    });

    buttonContainerRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(buttonContainerRef.current, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'pill',
      width: 260
    });
  }, [googleIdentityReady, googleLoginUri, googleUser, onGoogleSignIn]);

  return (
    <div className="google-signin-card">
      <div className="eyebrow eyebrow--muted">Google sign-in</div>
      {googleUser ? (
        <div className="google-signin-card__profile">
          {googleUser.picture ? <img className="google-signin-card__avatar" src={googleUser.picture} alt={googleUser.name} /> : null}
          <div>
            <div className="google-signin-card__name">{googleUser.name}</div>
            <div className="muted-text">{googleUser.email || 'Signed in with Google'}</div>
          </div>
          <button className="btn btn-secondary" type="button" onClick={onGoogleSignOut}>
            Sign out Google
          </button>
        </div>
      ) : GOOGLE_CLIENT_ID ? (
        <>
          <p className="section-copy">Connect a Google account for an easier sign-in flow and quick access to Google Maps review actions.</p>
          {googleIdentityReady ? <div ref={buttonContainerRef} /> : <div className="muted-text">Loading Google sign-in...</div>}
        </>
      ) : (
        <div className="muted-text">Add `VITE_GOOGLE_CLIENT_ID` to enable Google sign-in.</div>
      )}

      {error ? <div className="error-banner">{error}</div> : null}
    </div>
  );
}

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
  const location = useLocation();
  const navigate = useNavigate();
  const [activeUser, setActiveUser] = useState(null);
  const [googleUser, setGoogleUser] = useState(() => {
    try {
      const stored = window.localStorage.getItem(GOOGLE_SESSION_STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch (_error) {
      return null;
    }
  });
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
  const [optimizationsOn, setOptimizationsOn] = useState(() => {
    const storedValue = window.localStorage.getItem(QUERY_OPTIMIZATIONS_STORAGE_KEY);
    if (storedValue === null) {
      setOptimizationsEnabled(true);
      return true;
    }

    const nextValue = storedValue === 'true';
    setOptimizationsEnabled(nextValue);
    return nextValue;
  });
  const [googleIdentityReady, setGoogleIdentityReady] = useState(Boolean(window.google?.accounts?.id));

  useEffect(() => subscribeToOptimizationMode(setOptimizationsOn), []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const encodedGoogleAuth = params.get('google_auth');
    const googleAuthError = params.get('google_auth_error');

    if (!encodedGoogleAuth && !googleAuthError) {
      return;
    }

    if (encodedGoogleAuth) {
      try {
        const decoded = JSON.parse(window.atob(encodedGoogleAuth));
        applyGoogleUser(decoded);
      } catch (error) {
        console.error(error);
      }
    }

    if (googleAuthError) {
      setSignInError(googleAuthError);
      setSignInOpen(true);
    }

    navigate(location.pathname, { replace: true });
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      return;
    }

    const existingScript = document.querySelector('script[data-google-gsi="true"]');
    if (existingScript) {
      if (window.google?.accounts?.id) {
        setGoogleIdentityReady(true);
      } else {
        existingScript.addEventListener('load', () => setGoogleIdentityReady(true), { once: true });
      }
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = 'true';
    script.addEventListener('load', () => setGoogleIdentityReady(true), { once: true });
    document.head.appendChild(script);
  }, []);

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

  function applyGoogleUser(user) {
    setGoogleUser(user);
    if (user) {
      window.localStorage.setItem(GOOGLE_SESSION_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(GOOGLE_SESSION_STORAGE_KEY);
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function checkBackendHealth() {
      try {
        await fetchJson('/health/db', { trackTiming: false });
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

  function handleOptimizationToggle() {
    const nextValue = !getOptimizationsEnabled();
    setOptimizationsEnabled(nextValue);
    window.localStorage.setItem(QUERY_OPTIMIZATIONS_STORAGE_KEY, String(nextValue));
  }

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
            <Link className="brand-lockup" to="/" target="_self">
              <span className="brand-mark">
                <span className="brand-mark__dot" />
                EatAtPenn
              </span>
              <small>Restaurant discovery for Philadelphia and beyond</small>
            </Link>
            {activeUser ? (
              <Link className="reviewer-inline-pill" to={`/users/${activeUser.user_id}`} target="_self">
                <span className="reviewer-inline-pill__label">Reviewer</span>
                <span>{activeUser.name}</span>
              </Link>
            ) : null}
            {googleUser ? (
              <div className="reviewer-inline-pill reviewer-inline-pill--google">
                <span className="reviewer-inline-pill__label">Google</span>
                <span>{googleUser.email || googleUser.name}</span>
              </div>
            ) : null}
          </div>
          <div className="header-status-group">
            <div className={`backend-indicator backend-indicator--${backendStatus.state}`}>
              <span className="backend-indicator__dot" />
              {backendStatus.label}
            </div>
            <QueryTimerBadge />
          </div>
          <div className="header-actions">
            <nav className="top-nav">
              <Link to="/" target="_self">Discover</Link>
              <Link to="/search" target="_self">Search</Link>
              <Link to="/insights" target="_self">Insights</Link>
              <Link to={activeUser ? `/users/${activeUser.user_id}` : '/users'} target="_self">Profile</Link>
              <button
                className={`top-nav__toggle ${optimizationsOn ? 'top-nav__toggle--active' : ''}`}
                type="button"
                onClick={handleOptimizationToggle}
                aria-pressed={optimizationsOn}
                title={optimizationsOn ? 'Use the optimized query path' : 'Temporarily disable index-assisted query optimizations for comparison'}
              >
                Enable optimizations
              </button>
              <Link
                className="top-nav__cta"
                to={`/search/area?city=${encodeURIComponent(exploreLocation.city)}&state=${encodeURIComponent(exploreLocation.state)}&takeout=true`}
                target="_self"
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

      <FromTeamPanel />
    </div>
  );
}
