import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchJson } from '../api.js';
import Loading from '../components/Loading.jsx';

export default function UserReviewsPage() {
  const { userId } = useParams();
  const [resolvedUser, setResolvedUser] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadReviews() {
      setLoading(true);
      setError('');

      try {
        const [userData, activityData] = await Promise.all([
          fetchJson(`/users/${userId}`),
          fetchJson(`/users/${userId}/activity?limit=100`)
        ]);

        if (isMounted) {
          setResolvedUser(userData);
          setActivity(activityData);
        }
      } catch (err) {
        console.error(err);
        if (isMounted) {
          setResolvedUser(null);
          setActivity([]);
          setError(err.message || 'Unable to load reviewer activity.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadReviews();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  if (loading) return <Loading />;

  return (
    <div className="reviews-page">
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="eyebrow">Reviewer activity</div>
            <h1 className="detail-title">{resolvedUser?.name || 'Reviewer'}&apos;s reviews</h1>
            <p className="section-copy">Recent restaurants this reviewer has rated, ordered by review date.</p>
          </div>
          <Link className="btn btn-secondary" to={`/users/${userId}`} target="_self">
            Back to profile
          </Link>
        </div>

        {error ? <div className="error-banner">{error}</div> : null}
        {activity.length === 0 ? <div className="empty-state">No recent activity found for this user.</div> : null}

        <div className="profile-stack">
          {activity.map((row, idx) => (
            <div className="activity-item activity-item--card" key={`${row.business_id}-${row.review_date}-${idx}`}>
              <Link className="activity-link" to={`/businesses/${row.business_id}`} target="_self">{row.business_name}</Link>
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
  );
}
