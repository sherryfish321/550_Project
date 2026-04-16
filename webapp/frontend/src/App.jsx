import React, { useEffect, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import SearchResultsPage from './pages/SearchResultsPage.jsx';
import BusinessDetailPage from './pages/BusinessDetailPage.jsx';
import UserProfilePage from './pages/UserProfilePage.jsx';
import { getCityCenters, getFallbackUserId } from './mockData.js';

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
  const [exploreLocation, setExploreLocation] = useState({
    city: 'Philadelphia',
    state: 'PA',
    label: 'Philadelphia'
  });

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
            <small>Intentional dining discovery for Philadelphia and beyond</small>
          </Link>
          <nav className="top-nav">
            <Link to="/">Discover</Link>
            <Link to="/search?city=Philadelphia&state=PA&takeout=true">Search</Link>
            <Link to={`/users/${getFallbackUserId()}`}>Profiles</Link>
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
          <Route path="/users/:userId" element={<UserProfilePage />} />
        </Routes>
      </main>
    </div>
  );
}
