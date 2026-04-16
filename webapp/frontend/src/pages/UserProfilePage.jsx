import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchJson } from '../api.js';
import Loading from '../components/Loading.jsx';
import { getFallbackUserId, getGenerousReviewers, getMapQueryForLocation, getTopCityForUser, getUserActivity } from '../mockData.js';
import RestaurantMap from '../components/RestaurantMap.jsx';
import { getAllMockRestaurants } from '../mockData.js';

export default function UserProfilePage() {
  const { userId } = useParams();
  const [topCity, setTopCity] = useState([]);
  const [activity, setActivity] = useState([]);
  const [generous, setGenerous] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadUserPage() {
      try {
        const resolvedUserId = userId || getFallbackUserId();
        const [topCityData, activityData, generousData] = await Promise.allSettled([
          fetchJson(`/users/${resolvedUserId}/top-city`),
          fetchJson(`/users/${resolvedUserId}/activity?limit=20`),
          fetchJson('/users/generous-reviewers?limit=20')
        ]);

        if (!isMounted) {
          return;
        }

        setTopCity(topCityData.status === 'fulfilled' ? topCityData.value : getTopCityForUser(resolvedUserId));
        setActivity(activityData.status === 'fulfilled' ? activityData.value : getUserActivity(resolvedUserId, 20));
        setGenerous(generousData.status === 'fulfilled' ? generousData.value : getGenerousReviewers(20));

        if ([topCityData, activityData, generousData].some((result) => result.status === 'rejected')) {
          setUsingFallback(true);
          setError('Showing demo profile analytics while the live user endpoints are unavailable.');
        } else {
          setUsingFallback(false);
          setError('');
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          const resolvedUserId = userId || getFallbackUserId();
          setTopCity(getTopCityForUser(resolvedUserId));
          setActivity(getUserActivity(resolvedUserId, 20));
          setGenerous(getGenerousReviewers(20));
          setUsingFallback(true);
          setError(err.message || 'Unable to load user profile.');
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

  return (
    <div className="profile-grid">
      <div>
        <section className="profile-card">
          <div className="eyebrow">Reviewer profile</div>
          <h1 className="profile-title" style={{ marginTop: '12px' }}>Avery Bennett</h1>
          <p className="section-copy">
            A profile surface designed to feel analytical and personal at the same time.
          </p>
          {usingFallback ? <div className="fallback-banner">{error}</div> : null}

          <div className="detail-metrics" style={{ marginTop: '18px' }}>
            <div className="metric-card">
              <div className="metric-label">Top city</div>
              <div className="metric-value">{topCity[0]?.city || 'Philadelphia'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Reviews there</div>
              <div className="metric-value">{topCity[0]?.city_count || 0}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Generous rank pool</div>
              <div className="metric-value">{generous.length}</div>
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
              <h2 className="section-title">Where this user has been eating</h2>
            </div>
          </div>
          <div className="profile-stack">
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

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Behavior insight</div>
              <h2 className="section-title">Generous reviewers</h2>
              <p className="section-copy">
                A <strong>generous reviewer</strong> is someone whose ratings tend to run above the average rating that
                each business usually receives.
              </p>
            </div>
          </div>
          <div className="profile-stack">
            {generous.map((row) => (
              <div key={row.user_id} className="restaurant-card">
                <div className="restaurant-card__top">
                  <div>
                    <div className="eyebrow">{row.user_id}</div>
                    <h3 style={{ marginTop: '10px' }}>{row.name}</h3>
                  </div>
                  <div className="restaurant-card__score">{row.total_reviews} reviews</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="location-callout">
        <RestaurantMap
          restaurants={getAllMockRestaurants()}
          title={`Top reviewed city: ${getMapQueryForLocation(topCity[0]?.city || 'Philadelphia', 'PA')}`}
          subtitle="A clickable city map still gives the profile page a spatial anchor without extra filler sections."
        />
      </div>
    </div>
  );
}
