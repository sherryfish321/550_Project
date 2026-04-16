import React, { useEffect, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import SearchResultsPage from './pages/SearchResultsPage.jsx';
import BusinessDetailPage from './pages/BusinessDetailPage.jsx';
import UserProfilePage from './pages/UserProfilePage.jsx';
import { getCityCenters } from './mockData.js';
import { fetchJson } from './api.js';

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
  const [defaultUserId, setDefaultUserId] = useState(null);
  const [backendStatus, setBackendStatus] = useState({
    state: 'checking',
    label: 'Checking backend...'
  });
  const [exploreLocation, setExploreLocation] = useState({
    city: 'Philadelphia',
    state: 'PA',
    label: 'Philadelphia'
  });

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

    async function loadDefaultUser() {
      try {
        const user = await fetchJson('/users/default');
        if (isMounted) {
          setDefaultUserId(user.user_id);
        }
      } catch (error) {
        console.error(error);
      }
    }

    checkBackendHealth();
    loadDefaultUser();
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
          <nav className="top-nav">
            <Link to="/">Discover</Link>
            <Link to="/search?city=Philadelphia&state=PA&takeout=true">Search</Link>
            <Link to={defaultUserId ? `/users/${defaultUserId}` : '/users'}>Profiles</Link>
            <Link
              className="top-nav__cta"
              to={`/search?city=${encodeURIComponent(exploreLocation.city)}&state=${encodeURIComponent(exploreLocation.state)}&takeout=true`}
            >
              Explore {exploreLocation.label}
            </Link>
          </nav>
        </div>
      </header>

      <main className="page-shell">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchResultsPage />} />
          <Route path="/businesses/:businessId" element={<BusinessDetailPage />} />
          <Route path="/users" element={<UserProfilePage />} />
          <Route path="/users/:userId" element={<UserProfilePage />} />
        </Routes>
      </main>
    </div>
  );
}
