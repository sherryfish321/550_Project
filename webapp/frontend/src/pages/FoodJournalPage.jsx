import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchJson } from '../api.js';
import Loading from '../components/Loading.jsx';
import demoStampMay01 from '../assets/journal-demo/may-01.png';
import demoStampMay02 from '../assets/journal-demo/may-02.png';
import demoStampMay03 from '../assets/journal-demo/may-03.png';
import demoStampMay04 from '../assets/journal-demo/may-04.png';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEMO_MONTH_KEY = '2026-05';
const DEMO_REVIEWER_ID = 'pb4r35GQnVCsfM8My6IHJw';
const DEMO_START_MONTH = new Date(2026, 4, 1);
const DEMO_JOURNAL_ENTRIES = {
  1: {
    image: demoStampMay01,
    fileName: 'Subject.png',
    addedAt: '2026-05-01T12:00:00.000Z'
  },
  2: {
    image: demoStampMay02,
    fileName: 'Subject 2.png',
    addedAt: '2026-05-02T12:00:00.000Z'
  },
  3: {
    image: demoStampMay03,
    fileName: 'Subject 3.png',
    addedAt: '2026-05-03T12:00:00.000Z'
  },
  4: {
    image: demoStampMay04,
    fileName: 'Subject 4.png',
    addedAt: '2026-05-04T12:00:00.000Z'
  }
};
const DEMO_JOURNAL_REVIEWS = [
  {
    business_id: 'kDzp5FXnuG3Pwk6orhfl8A',
    business_name: 'Circles + Squares',
    city: 'Philadelphia',
    state: 'PA',
    stars: 5,
    review_date: '2026-05-01T12:00:00.000Z',
    isDemo: true
  },
  {
    business_id: 'Ktg3ahIxk0JIkJwXAqu2ew',
    business_name: 'Hikari Sushi',
    city: 'Philadelphia',
    state: 'PA',
    stars: 5,
    review_date: '2026-05-02T12:00:00.000Z',
    isDemo: true
  },
  {
    business_id: 'qjGS_7iaQDpbVhS6W8qkHQ',
    business_name: 'The Sweet Life Bakeshop',
    city: 'Philadelphia',
    state: 'PA',
    stars: 5,
    review_date: '2026-05-03T12:00:00.000Z',
    isDemo: true
  },
  {
    business_id: '-fs09akgCKv5rTTy7iUHUg',
    business_name: 'ICI Macarons & Cafe',
    city: 'Philadelphia',
    state: 'PA',
    stars: 5,
    review_date: '2026-05-04T12:00:00.000Z',
    isDemo: true
  }
];

function initialMonthForUser(userId) {
  return userId === DEMO_REVIEWER_ID ? DEMO_START_MONTH : new Date();
}

function monthKeyFromDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function dateKeyFromDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function monthRangeFromDate(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return {
    startDate: dateKeyFromDate(start),
    endDate: dateKeyFromDate(end)
  };
}

function dayFromReviewDate(reviewDate) {
  const dayText = String(reviewDate || '').slice(8, 10);
  const day = Number.parseInt(dayText, 10);
  return Number.isNaN(day) ? null : day;
}

function groupReviewsByDay(reviews) {
  return reviews.reduce((grouped, review) => {
    const day = dayFromReviewDate(review.review_date);
    if (!day) {
      return grouped;
    }

    return {
      ...grouped,
      [day]: [...(grouped[day] || []), review]
    };
  }, {});
}

function buildCalendarDays(activeDate) {
  const year = activeDate.getFullYear();
  const month = activeDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const firstWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];

  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push({ key: `blank-${i}`, blank: true });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      key: `${year}-${month + 1}-${day}`,
      day,
      blank: false
    });
  }

  return cells;
}

function monthLabel(activeDate) {
  return activeDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

function defaultEntriesForMonth(monthKey) {
  return monthKey === DEMO_MONTH_KEY ? DEMO_JOURNAL_ENTRIES : {};
}

function demoReviewsForMonth(userId, monthKey) {
  return userId === DEMO_REVIEWER_ID && monthKey === DEMO_MONTH_KEY ? DEMO_JOURNAL_REVIEWS : [];
}

export default function FoodJournalPage() {
  const { userId } = useParams();
  const [resolvedUser, setResolvedUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [error, setError] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [activeMonth, setActiveMonth] = useState(() => initialMonthForUser(userId));
  const [entries, setEntries] = useState({});
  const [reviewsByDay, setReviewsByDay] = useState({});
  const [selectedDay, setSelectedDay] = useState(1);
  const fileInputRef = useRef(null);

  const monthStorageKey = useMemo(
    () => `eatatpenn-food-journal:${userId}:${monthKeyFromDate(activeMonth)}`,
    [userId, activeMonth]
  );

  useEffect(() => {
    let isMounted = true;

    async function loadUser() {
      setLoading(true);
      try {
        const [user, latestActivity] = await Promise.all([
          fetchJson(`/users/${userId}`),
          userId === DEMO_REVIEWER_ID
            ? Promise.resolve([])
            : fetchJson(`/users/${userId}/activity?limit=1`)
        ]);
        if (isMounted) {
          setResolvedUser(user);
          if (userId === DEMO_REVIEWER_ID) {
            setActiveMonth(DEMO_START_MONTH);
            setSelectedDay(1);
          } else if (latestActivity[0]?.review_date) {
            const latestReviewDate = new Date(latestActivity[0].review_date);
            setActiveMonth(new Date(latestReviewDate.getFullYear(), latestReviewDate.getMonth(), 1));
            setSelectedDay(latestReviewDate.getDate());
          } else {
            setActiveMonth(new Date());
            setSelectedDay(new Date().getDate());
          }
          setError('');
        }
      } catch (err) {
        console.error(err);
        if (isMounted) {
          setResolvedUser(null);
          setError(err.message || 'Unable to load this reviewer journal.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadUser();
    return () => {
      isMounted = false;
    };
  }, [userId]);

  useEffect(() => {
    let isMounted = true;
    const { startDate, endDate } = monthRangeFromDate(activeMonth);

    async function loadMonthlyReviews() {
      setReviewsLoading(true);
      setReviewError('');

      try {
        const params = new URLSearchParams({
          startDate,
          endDate,
          limit: '500'
        });
        const reviews = await fetchJson(`/users/${userId}/activity?${params.toString()}`);
        if (isMounted) {
          setReviewsByDay(groupReviewsByDay([
            ...demoReviewsForMonth(userId, monthKeyFromDate(activeMonth)),
            ...reviews
          ]));
        }
      } catch (err) {
        console.error(err);
        if (isMounted) {
          setReviewsByDay(groupReviewsByDay(demoReviewsForMonth(userId, monthKeyFromDate(activeMonth))));
          setReviewError(err.message || 'Unable to load reviews for this month.');
        }
      } finally {
        if (isMounted) {
          setReviewsLoading(false);
        }
      }
    }

    loadMonthlyReviews();

    return () => {
      isMounted = false;
    };
  }, [activeMonth, userId]);

  useEffect(() => {
    try {
      const monthKey = monthKeyFromDate(activeMonth);
      const defaultEntries = defaultEntriesForMonth(monthKey);
      const stored = window.localStorage.getItem(monthStorageKey);
      const storedEntries = stored ? JSON.parse(stored) : {};
      setEntries({ ...defaultEntries, ...storedEntries });
    } catch (err) {
      console.error(err);
      setEntries(defaultEntriesForMonth(monthKeyFromDate(activeMonth)));
    }
  }, [activeMonth, monthStorageKey]);

  const calendarDays = useMemo(() => buildCalendarDays(activeMonth), [activeMonth]);
  const selectedEntry = entries[selectedDay] ?? null;
  const selectedReviews = reviewsByDay[selectedDay] || [];
  const stampCount = Object.keys(entries).length;
  const reviewDayCount = Object.keys(reviewsByDay).length;
  const monthlyReviewCount = Object.values(reviewsByDay).reduce((total, reviews) => total + reviews.length, 0);

  function persistEntries(nextEntries) {
    setEntries(nextEntries);
    window.localStorage.setItem(monthStorageKey, JSON.stringify(nextEntries));
  }

  function shiftMonth(direction) {
    setActiveMonth((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
    setSelectedDay(1);
  }

  function handleUploadClick() {
    fileInputRef.current?.click();
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const nextEntries = {
        ...entries,
        [selectedDay]: {
          image: reader.result,
          fileName: file.name,
          addedAt: new Date().toISOString()
        }
      };
      persistEntries(nextEntries);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function clearSelectedDay() {
    const nextEntries = { ...entries };
    delete nextEntries[selectedDay];
    persistEntries(nextEntries);
  }

  if (loading) return <Loading />;
  if (!resolvedUser) return <p>{error || 'Reviewer not found.'}</p>;

  return (
    <div className="journal-page">
      <section className="journal-hero panel">
        <div className="journal-hero__copy">
          <div className="eyebrow">Food stamp journal</div>
          <h1 className="hero-title hero-title--compact">{resolvedUser.name}&apos;s monthly food collection</h1>
          <p className="section-copy">
            Treat each meal like a collectible sticker. Review dates automatically land on the calendar, and you can add a food photo stamp for any day.
          </p>

          <div className="journal-hero__actions">
            <Link className="btn btn-secondary" to={`/users/${userId}`} target="_self">
              Back to profile
            </Link>
            <button className="btn btn-primary" type="button" onClick={handleUploadClick}>
              Add food stamp
            </button>
          </div>

          <div className="journal-note">
            Review history is pulled from this reviewer&apos;s activity dates. Uploaded stamps stay saved locally for this browser.
          </div>
        </div>

        <div className="journal-summary">
          <div className="metric-card">
            <div className="metric-label">Month</div>
            <div className="metric-value metric-value--small">{monthLabel(activeMonth)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Stamps collected</div>
            <div className="metric-value">{stampCount}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Reviews this month</div>
            <div className="metric-value">{monthlyReviewCount}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Review days</div>
            <div className="metric-value">{reviewDayCount}</div>
          </div>
        </div>
      </section>

      <div className="journal-layout">
        <section className="panel journal-calendar-panel">
          <div className="journal-calendar__header">
            <button className="journal-nav-button" type="button" onClick={() => shiftMonth(-1)}>
              ‹
            </button>
            <div>
              <div className="eyebrow eyebrow--muted">Monthly board</div>
              <h2 className="section-title">{monthLabel(activeMonth)}</h2>
            </div>
            <button className="journal-nav-button" type="button" onClick={() => shiftMonth(1)}>
              ›
            </button>
          </div>

          <div className="journal-weekdays">
            {WEEKDAY_LABELS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>

          {reviewError ? <div className="error-banner">{reviewError}</div> : null}
          {reviewsLoading ? <div className="journal-loading-note">Loading review dates...</div> : null}

          <div className="journal-grid">
            {calendarDays.map((cell) => {
              if (cell.blank) {
                return <div className="journal-day journal-day--blank" key={cell.key} />;
              }

              const entry = entries[cell.day];
              const dayReviews = reviewsByDay[cell.day] || [];
              const isSelected = selectedDay === cell.day;

              return (
                <button
                  key={cell.key}
                  type="button"
                  className={`journal-day ${isSelected ? 'journal-day--selected' : ''} ${entry ? 'journal-day--filled' : ''} ${dayReviews.length ? 'journal-day--reviewed' : ''}`}
                  onClick={() => setSelectedDay(cell.day)}
                >
                  <span className="journal-day__number">{cell.day}</span>
                  {entry ? (
                    <img className="journal-day__stamp" src={entry.image} alt={`Food stamp for day ${cell.day}`} />
                  ) : null}
                  {dayReviews.length ? (
                    <span className="journal-day__review-badge" title={`${dayReviews.length} review${dayReviews.length === 1 ? '' : 's'}`}>
                      ★ {dayReviews.length}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel journal-detail-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Day detail</div>
              <h2 className="section-title">Day {selectedDay}</h2>
              <p className="section-copy">
                Upload one food image for this day, or use the review activity below as the date anchor for the journal.
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            className="journal-hidden-input"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
          />

          {selectedEntry ? (
            <div className="journal-preview">
              <div className="journal-preview__frame">
                <img src={selectedEntry.image} alt={`Food stamp for day ${selectedDay}`} />
              </div>
              <div className="journal-preview__meta">
                <div className="metric-label">Current stamp</div>
                <strong>{selectedEntry.fileName}</strong>
                {selectedReviews.length ? (
                  <p className="muted-text">Linked to {selectedReviews.length} review{selectedReviews.length === 1 ? '' : 's'} on this date.</p>
                ) : null}
              </div>
              <div className="journal-preview__actions">
                <button className="btn btn-primary" type="button" onClick={handleUploadClick}>
                  Replace stamp
                </button>
                <button className="btn btn-secondary" type="button" onClick={clearSelectedDay}>
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="journal-empty">
              <div className="journal-empty__icon">{selectedReviews.length ? '★' : '✦'}</div>
              <h3>{selectedReviews.length ? 'Review date found' : 'No stamp yet'}</h3>
              <p className="section-copy">
                {selectedReviews.length
                  ? 'This day already has review activity. Add a food photo if you want to turn it into a stamp.'
                  : 'Add a food photo for this day and it will drop into the calendar like a sticker.'}
              </p>
              <button className="btn btn-primary" type="button" onClick={handleUploadClick}>
                Upload photo
              </button>
            </div>
          )}

          <div className="journal-review-list">
            <div>
              <div className="eyebrow eyebrow--muted">Linked reviews</div>
              <h3 className="journal-review-list__title">
                {selectedReviews.length ? `${selectedReviews.length} review${selectedReviews.length === 1 ? '' : 's'} on this day` : 'No reviews on this day'}
              </h3>
            </div>
            {selectedReviews.length ? (
              selectedReviews.map((review, index) => (
                <Link
                  className="journal-review-card"
                  key={`${review.business_id}-${review.review_date}-${index}`}
                  to={`/businesses/${review.business_id}`}
                  target="_self"
                >
                  <div>
                    <strong>{review.business_name}</strong>
                    <p className="muted-text">{review.city}, {review.state}</p>
                  </div>
                  <div className="chip-row">
                    {review.isDemo ? <span className="chip">Demo</span> : null}
                    <span className="chip">★ {review.stars}</span>
                  </div>
                </Link>
              ))
            ) : (
              <p className="section-copy">Reviews from this reviewer will appear here when their review_date falls on the selected day.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
