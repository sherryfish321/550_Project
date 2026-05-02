import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchJson } from '../api.js';
import Loading from '../components/Loading.jsx';

const INSIGHT_TABS = [
  {
    key: 'mostReviewed',
    eyebrow: 'Philadelphia favorites',
    title: 'Most reviewed restaurants',
    description: 'The busiest restaurant names in Philadelphia based on total review volume.',
    metricLabel: 'Review volume'
  },
  {
    key: 'topRated',
    eyebrow: 'Reliable standouts',
    title: 'Highest rated with at least 50 reviews',
    description: 'Top restaurants that still look strong even after filtering out tiny sample sizes.',
    metricLabel: 'Rating'
  },
  {
    key: 'takeoutSpots',
    eyebrow: 'Quick pickup',
    title: 'Best takeout spots',
    description: 'Places that combine strong ratings with takeout availability for easy weeknight decisions.',
    metricLabel: 'Takeout picks'
  },
  {
    key: 'nearCampus',
    eyebrow: 'Penn nearby',
    title: 'Closest to UPenn',
    description: 'Restaurants ranked by proximity to Penn so students can find nearby options fast.',
    metricLabel: 'Campus distance'
  }
];

function formatDistance(distance) {
  const value = Number(distance);
  if (!Number.isFinite(value)) {
    return 'Nearby';
  }
  if (value < 0.01) {
    return 'Very close';
  }
  if (value < 0.03) {
    return 'Walkable';
  }
  if (value < 0.06) {
    return 'Close to campus';
  }
  return 'Further out';
}

function getBadge(tabKey, item) {
  switch (tabKey) {
    case 'mostReviewed':
      return `${item.review_count} reviews`;
    case 'topRated':
      return `${item.stars} stars`;
    case 'takeoutSpots':
      return item.is_open === 1 ? 'Open now' : 'Closed now';
    case 'nearCampus':
      return formatDistance(item.campus_distance);
    default:
      return '';
  }
}

function getMeta(tabKey, item) {
  switch (tabKey) {
    case 'mostReviewed':
      return `${item.stars} stars · ${item.is_open === 1 ? 'Open' : 'Closed'}`;
    case 'topRated':
      return `${item.review_count} reviews · ${item.restaurants_takeout ? 'Takeout' : 'Dine-in leaning'}`;
    case 'takeoutSpots':
      return `${item.stars} stars · ${item.review_count} reviews`;
    case 'nearCampus':
      return `${item.address || `${item.city}, ${item.state}`} · ${item.stars} stars`;
    default:
      return '';
  }
}

function SpotlightCard({ tabKey, item, rank }) {
  return (
    <Link className={`spotlight-card spotlight-card--rank-${rank}`} to={`/businesses/${item.business_id}`} target="_self">
      <div className="spotlight-card__rank">#{rank}</div>
      <div className="spotlight-card__eyebrow">{getBadge(tabKey, item)}</div>
      <h3 className="spotlight-card__title">{item.name}</h3>
      <p className="spotlight-card__meta">{getMeta(tabKey, item)}</p>
      <div className="spotlight-card__footer">
        <span>{item.city}, {item.state}</span>
        <span>View details</span>
      </div>
    </Link>
  );
}

function RankedCard({ tabKey, item, rank }) {
  return (
    <Link className="ranked-card" to={`/businesses/${item.business_id}`} target="_self">
      <div className="ranked-card__rank">#{rank}</div>
      <div className="ranked-card__body">
        <div className="ranked-card__topline">
          <h4>{item.name}</h4>
          <span className="ranked-card__badge">{getBadge(tabKey, item)}</span>
        </div>
        <p>{getMeta(tabKey, item)}</p>
      </div>
    </Link>
  );
}

export default function InsightsPage() {
  const [mostReviewed, setMostReviewed] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [takeoutSpots, setTakeoutSpots] = useState([]);
  const [nearCampus, setNearCampus] = useState([]);
  const [activeTab, setActiveTab] = useState('mostReviewed');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadInsights() {
      setLoading(true);
      setError('');

      try {
        const [reviewed, rated, takeout, campus] = await Promise.all([
          fetchJson('/analytics/philadelphia-most-reviewed?limit=10'),
          fetchJson('/analytics/philadelphia-top-rated?limit=10&minReviews=50'),
          fetchJson('/analytics/philadelphia-takeout?limit=10'),
          fetchJson('/analytics/upenn-nearby?limit=10')
        ]);

        if (!isMounted) {
          return;
        }

        setMostReviewed(reviewed);
        setTopRated(rated);
        setTakeoutSpots(takeout);
        setNearCampus(campus);
      } catch (err) {
        if (!isMounted) {
          return;
        }

        console.error(err);
        setError(err.message || 'Unable to load Philadelphia insights.');
        setMostReviewed([]);
        setTopRated([]);
        setTakeoutSpots([]);
        setNearCampus([]);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadInsights();

    return () => {
      isMounted = false;
    };
  }, []);

  const tabData = useMemo(
    () => ({
      mostReviewed,
      topRated,
      takeoutSpots,
      nearCampus
    }),
    [mostReviewed, topRated, takeoutSpots, nearCampus]
  );

  const activeConfig = INSIGHT_TABS.find((tab) => tab.key === activeTab) ?? INSIGHT_TABS[0];
  const activeRows = tabData[activeConfig.key] ?? [];
  const spotlightRows = activeRows.slice(0, 3);
  const rankedRows = activeRows.slice(3);

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="insights-layout">
      <section className="hero-card hero-card--insights">
        <div>
          <span className="eyebrow">Philadelphia insights</span>
          <h1 className="hero-title">See what stands out around Penn.</h1>
          <p className="hero-copy">
            Move through four focused ranking views built for real restaurant decisions: what is most popular,
            what is actually highly rated, what works best for takeout, and what is easiest to grab near campus.
          </p>
        </div>

        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-label">Ranking views</div>
            <div className="metric-value">{INSIGHT_TABS.length}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Current focus</div>
            <div className="metric-value metric-value--small">{activeConfig.metricLabel}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Restaurants loaded</div>
            <div className="metric-value">{activeRows.length}</div>
          </div>
        </div>
      </section>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="eyebrow eyebrow--muted">Interactive ranking board</div>
            <h2 className="section-title">Philadelphia restaurant signals</h2>
            <p className="section-copy">{activeConfig.description}</p>
          </div>
        </div>

        <div className="insight-tabs" role="tablist" aria-label="Philadelphia insight tabs">
          {INSIGHT_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`insight-tab ${activeTab === tab.key ? 'insight-tab--active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <span className="insight-tab__eyebrow">{tab.eyebrow}</span>
              <span className="insight-tab__title">{tab.title}</span>
            </button>
          ))}
        </div>

        {activeRows.length === 0 ? (
          <div className="empty-state">No Philadelphia rankings are available for this view.</div>
        ) : (
          <div key={activeTab} className="insight-panel-animate">
            <div className="spotlight-grid">
              {spotlightRows.map((item, index) => (
                <SpotlightCard key={`${activeTab}-spotlight-${item.business_id}`} tabKey={activeTab} item={item} rank={index + 1} />
              ))}
            </div>

            <div className="ranked-stack">
              {rankedRows.map((item, index) => (
                <RankedCard
                  key={`${activeTab}-ranked-${item.business_id}`}
                  tabKey={activeTab}
                  item={item}
                  rank={index + 4}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
