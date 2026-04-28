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

function monthKeyFromDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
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

export default function FoodJournalPage() {
  const { userId } = useParams();
  const [resolvedUser, setResolvedUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeMonth, setActiveMonth] = useState(() => DEMO_START_MONTH);
  const [entries, setEntries] = useState({});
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
        const user = await fetchJson(`/users/${userId}`);
        if (isMounted) {
          setResolvedUser(user);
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
  const stampCount = Object.keys(entries).length;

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
            Treat each meal like a collectible sticker. Upload a food photo for each day and fill the month like a stamp book.
          </p>

          <div className="journal-hero__actions">
            <Link className="btn btn-secondary" to={`/users/${userId}`}>
              Back to profile
            </Link>
            <button className="btn btn-primary" type="button" onClick={handleUploadClick}>
              Add food stamp
            </button>
          </div>

          <div className="journal-note">
            Transparent PNGs will look the most like stickers. We can add automatic background removal as the next step.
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
            <div className="metric-label">Selected day</div>
            <div className="metric-value">{selectedDay}</div>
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

          <div className="journal-grid">
            {calendarDays.map((cell) => {
              if (cell.blank) {
                return <div className="journal-day journal-day--blank" key={cell.key} />;
              }

              const entry = entries[cell.day];
              const isSelected = selectedDay === cell.day;

              return (
                <button
                  key={cell.key}
                  type="button"
                  className={`journal-day ${isSelected ? 'journal-day--selected' : ''} ${entry ? 'journal-day--filled' : ''}`}
                  onClick={() => setSelectedDay(cell.day)}
                >
                  <span className="journal-day__number">{cell.day}</span>
                  {entry ? (
                    <img className="journal-day__stamp" src={entry.image} alt={`Food stamp for day ${cell.day}`} />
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
                Upload one food image for this day to build the month like a collectible sticker calendar.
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
              <div className="journal-empty__icon">✦</div>
              <h3>No stamp yet</h3>
              <p className="section-copy">
                Add a food photo for this day and it will drop into the calendar like a sticker.
              </p>
              <button className="btn btn-primary" type="button" onClick={handleUploadClick}>
                Upload photo
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
