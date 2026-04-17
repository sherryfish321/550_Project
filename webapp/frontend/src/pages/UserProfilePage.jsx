import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchJson } from '../api.js';
import Loading from '../components/Loading.jsx';
import RestaurantMap from '../components/RestaurantMap.jsx';

export default function UserProfilePage() {
  const { userId } = useParams();
  const [resolvedUser, setResolvedUser] = useState(null);
  const [topCity, setTopCity] = useState([]);
  const [activity, setActivity] = useState([]);
  const [generous, setGenerous] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generousError, setGenerousError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadUserPage() {
      setLoading(true);

      try {
        if (!userId) {
          throw new Error('No user ID was provided for this profile.');
        }

        const [userData, topCityData, activityData, generousData] = await Promise.allSettled([
          fetchJson(`/users/${userId}`),
          fetchJson(`/users/${userId}/top-city`),
          fetchJson(`/users/${userId}/activity?limit=20`),
          fetchJson('/users/generous-reviewers?limit=20')
        ]);

        if (!isMounted) {
          return;
        }

        setResolvedUser(userData.status === 'fulfilled' ? userData.value : null);
        setTopCity(topCityData.status === 'fulfilled' ? topCityData.value : []);
        setActivity(activityData.status === 'fulfilled' ? activityData.value : []);
        setGenerous(generousData.status === 'fulfilled' ? generousData.value : []);

        if ([userData, topCityData, activityData].some((result) => result.status === 'rejected')) {
          const firstError = [userData, topCityData, activityData]
            .find((result) => result.status === 'rejected');
          setError(firstError?.reason?.message || 'One or more core profile requests failed, so some sections may be empty.');
        } else {
          setError('');
        }

        if (generousData.status === 'rejected') {
          setGenerousError('Generous reviewers are unavailable right now.');
        } else {
          setGenerousError('');
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          setResolvedUser(null);
          setTopCity([]);
          setActivity([]);
          setGenerous([]);
          setError(err.message || 'Unable to load user profile.');
          setGenerousError('');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadUserPage();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  if (loading) return <Loading />;
  if (!resolvedUser) return <p>User not found.</p>;

  return (
    <div className="profile-grid">
      <div>
        <section className="profile-card">
          <div className="eyebrow">User profile</div>
          <h1 className="profile-title" style={{ marginTop: '12px' }}>{resolvedUser.name}</h1>
          <p className="section-copy">
            Review activity, top markets, and rating behavior for this user.
          </p>
          {error ? <div className="error-banner">{error}</div> : null}

          <div className="detail-metrics" style={{ marginTop: '18px' }}>
            <div className="metric-card">
              <div className="metric-label">Top city</div>
              <div className="metric-value">{topCity[0]?.city || 'Unknown'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Reviews there</div>
              <div className="metric-value">{topCity[0]?.city_count || 0}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Review count</div>
              <div className="metric-value">{resolvedUser.review_count ?? 0}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Average stars</div>
              <div className="metric-value">
                {resolvedUser.average_stars !== null && resolvedUser.average_stars !== undefined
                  ? Number(resolvedUser.average_stars).toFixed(2)
                  : 'N/A'}
              </div>
            </div>
          </div>

          <p className="muted-text" style={{ marginTop: '16px' }}>
            <strong>Generous rank pool</strong> is the number of reviewers currently identified as generous reviewers in
            this view.
          </p>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Recent activity</div>
              <h2 className="section-title">Recent restaurant activity</h2>
            </div>
          </div>
          <div className="profile-stack">
            {activity.length === 0 ? <div className="empty-state">No recent activity found for this user.</div> : null}
            {activity.map((row, idx) => (
              <div className="activity-item" key={idx}>
                <Link className="activity-link" to={`/businesses/${row.business_id}`}>{row.business_name}</Link>
                <p className="muted-text">{row.city}, {row.state}</p>
                <div className="chip-row">
                  <span className="chip">★ {row.stars}</span>
                  <span className="chip">{row.review_date}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="location-callout">
        <RestaurantMap
          restaurants={activity}
          title={`Top reviewed city: ${topCity[0]?.city || 'Unknown'}`}
          subtitle="Map points are pulled from businesses in this user's live review activity when coordinates are available."
        />

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Rating behavior</div>
              <h2 className="section-title">Generous reviewers</h2>
              <p className="section-copy">
                Generous reviewers are active users whose average rating trends above the platform-wide business average.
              </p>
            </div>
          </div>
          <div className="profile-stack">
            {generousError ? <div className="empty-state">{generousError}</div> : null}
            {!generousError && generous.length === 0 ? <div className="empty-state">No generous reviewers found.</div> : null}
            {generous.map((row) => (
              <div key={row.user_id} className="restaurant-card">
                <div className="restaurant-card__top">
                  <div>
                    <div className="eyebrow">{row.user_id}</div>
                    <h3 style={{ marginTop: '10px' }}>{row.name}</h3>
                  </div>
                  <div className="restaurant-card__score">{row.total_reviews} reviews</div>
                </div>
                <p className="muted-text">Average rating: {Number(row.average_stars).toFixed(2)}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
