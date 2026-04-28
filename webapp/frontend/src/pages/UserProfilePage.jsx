import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchJson } from '../api.js';
import Loading from '../components/Loading.jsx';
import RestaurantMap from '../components/RestaurantMap.jsx';
import RestaurantCard from '../components/RestaurantCard.jsx';

function buildSummary(user, topCity, tasteProfile) {
  const pieces = [];

  if (topCity?.city) {
    pieces.push(`Mostly reviews restaurants in ${topCity.city}.`);
  }

  if (tasteProfile?.avg_stars_given !== null && tasteProfile?.avg_stars_given !== undefined) {
    const avg = Number(tasteProfile.avg_stars_given);
    if (avg >= 4) {
      pieces.push('Tends to give strong ratings.');
    } else if (avg <= 3) {
      pieces.push('Usually rates places more critically.');
    } else {
      pieces.push('Has a balanced rating style.');
    }
  }

  if (tasteProfile?.takeout_reviews > 0 && tasteProfile?.activity_count > 0) {
    const share = tasteProfile.takeout_reviews / tasteProfile.activity_count;
    if (share >= 0.5) {
      pieces.push('Often reviews takeout-friendly spots.');
    }
  }

  return pieces.join(' ') || `${user?.name || 'This reviewer'} has recent dining activity worth exploring.`;
}

export default function UserProfilePage() {
  const { userId } = useParams();
  const [resolvedUser, setResolvedUser] = useState(null);
  const [topCity, setTopCity] = useState(null);
  const [activity, setActivity] = useState([]);
  const [tasteProfile, setTasteProfile] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadUserPage() {
      setLoading(true);
      setError('');

      try {
        if (!userId) {
          throw new Error('No user ID was provided for this profile.');
        }

        const [userData, topCityData, activityData, tasteData, recommendationData] = await Promise.allSettled([
          fetchJson(`/users/${userId}`),
          fetchJson(`/users/${userId}/top-city`),
          fetchJson(`/users/${userId}/activity?limit=20`),
          fetchJson(`/users/${userId}/taste-profile`),
          fetchJson(`/users/${userId}/recommendations?limit=6`)
        ]);

        if (!isMounted) {
          return;
        }

        setResolvedUser(userData.status === 'fulfilled' ? userData.value : null);
        setTopCity(topCityData.status === 'fulfilled' ? topCityData.value?.[0] ?? null : null);
        setActivity(activityData.status === 'fulfilled' ? activityData.value : []);
        setTasteProfile(tasteData.status === 'fulfilled' ? tasteData.value : null);
        setRecommendations(recommendationData.status === 'fulfilled' ? recommendationData.value : []);

        if ([userData, topCityData, activityData, tasteData].some((result) => result.status === 'rejected')) {
          const firstError = [userData, topCityData, activityData, tasteData]
            .find((result) => result.status === 'rejected');
          setError(firstError?.reason?.message || 'Some profile sections could not be loaded.');
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          setResolvedUser(null);
          setTopCity(null);
          setActivity([]);
          setTasteProfile(null);
          setRecommendations([]);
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

  const profileSummary = useMemo(
    () => buildSummary(resolvedUser, topCity, tasteProfile),
    [resolvedUser, topCity, tasteProfile]
  );

  if (loading) return <Loading />;
  if (!resolvedUser) return <p>User not found.</p>;

  return (
    <div className="profile-grid">
      <div>
        <section className="profile-card">
          <div className="eyebrow">Reviewer profile</div>
          <h1 className="profile-title" style={{ marginTop: '12px' }}>{resolvedUser.name}</h1>
          <p className="section-copy">{profileSummary}</p>
          {error ? <div className="error-banner">{error}</div> : null}

          <div className="detail-metrics" style={{ marginTop: '18px' }}>
            <div className="metric-card">
              <div className="metric-label">Top city</div>
              <div className="metric-value">{topCity?.city || 'Unknown'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Reviews there</div>
              <div className="metric-value">{topCity?.city_count || 0}</div>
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

          <div className="profile-journal-cta">
            <div>
              <div className="eyebrow eyebrow--muted">Food memory board</div>
              <p className="section-copy">
                Turn daily meals into a collectible monthly calendar with uploaded food stamps.
              </p>
            </div>
            <Link className="btn btn-primary" to={`/users/${userId}/journal`}>
              Open food journal
            </Link>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Recent activity</div>
              <h2 className="section-title">Latest reviewed restaurants</h2>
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
          title={topCity?.city ? `Recent activity around ${topCity.city}` : 'Recent activity map'}
          subtitle="Map points come from businesses this reviewer has visited recently."
        />

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Taste profile</div>
              <h2 className="section-title">Dining patterns</h2>
              <p className="section-copy">
                A quick snapshot of how this reviewer tends to explore restaurants.
              </p>
            </div>
          </div>

          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Avg stars given</div>
              <div className="metric-value">
                {tasteProfile?.avg_stars_given !== null && tasteProfile?.avg_stars_given !== undefined
                  ? Number(tasteProfile.avg_stars_given).toFixed(2)
                  : 'N/A'}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Takeout reviews</div>
              <div className="metric-value">{tasteProfile?.takeout_reviews ?? 0}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Open-spot reviews</div>
              <div className="metric-value">{tasteProfile?.open_spot_reviews ?? 0}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Tracked activity</div>
              <div className="metric-value">{tasteProfile?.activity_count ?? 0}</div>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Recommended next</div>
              <h2 className="section-title">Restaurants this reviewer may like</h2>
              <p className="section-copy">
                Suggested from the reviewer&apos;s most active city, excluding places they have already reviewed.
              </p>
            </div>
          </div>
          {recommendations.length === 0 ? (
            <div className="empty-state">No tailored recommendations are available for this reviewer yet.</div>
          ) : (
            <div className="featured-row">
              {recommendations.map((restaurant) => (
                <RestaurantCard key={`recommended-${restaurant.business_id}`} restaurant={restaurant} compact />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
