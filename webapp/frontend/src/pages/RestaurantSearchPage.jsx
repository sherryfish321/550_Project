import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchJson } from '../api.js';
import RestaurantCard from '../components/RestaurantCard.jsx';
import Loading from '../components/Loading.jsx';

const CUISINE_PRESETS = [
  { label: 'American', emoji: '🍔', vibe: 'Reliable crowd favorite', accent: 'sunset' },
  { label: 'Breakfast', emoji: '🍳', vibe: 'Easy morning pick', accent: 'gold' },
  { label: 'Brunch', emoji: '🥞', vibe: 'Weekend crowd-pleaser', accent: 'gold' },
  { label: 'Burgers', emoji: '🍔', vibe: 'Casual and satisfying', accent: 'sunset' },
  { label: 'Sandwiches', emoji: '🥪', vibe: 'Quick bite energy', accent: 'latte' },
  { label: 'Pizza', emoji: '🍕', vibe: 'Late-night classic', accent: 'sunset' },
  { label: 'Sushi', emoji: '🍣', vibe: 'Fresh and polished', accent: 'ocean' },
  { label: 'Japanese', emoji: '🍱', vibe: 'Clean and composed', accent: 'ocean' },
  { label: 'Chinese', emoji: '🥡', vibe: 'Comforting and shareable', accent: 'berry' },
  { label: 'Korean', emoji: '🍲', vibe: 'Bold table energy', accent: 'orchid' },
  { label: 'Thai', emoji: '🍜', vibe: 'Bold and bright', accent: 'orchid' },
  { label: 'Vietnamese', emoji: '🍲', vibe: 'Fresh and aromatic', accent: 'garden' },
  { label: 'Indian', emoji: '🍛', vibe: 'Spiced and warming', accent: 'sunset' },
  { label: 'Mexican', emoji: '🌮', vibe: 'Lively and shareable', accent: 'sunset' },
  { label: 'Italian', emoji: '🍝', vibe: 'Cozy dinner classic', accent: 'berry' },
  { label: 'Mediterranean', emoji: '🥙', vibe: 'Bright and savory', accent: 'garden' },
  { label: 'Seafood', emoji: '🦐', vibe: 'Fresh catch feeling', accent: 'ocean' },
  { label: 'Steakhouses', emoji: '🥩', vibe: 'Big-night dinner', accent: 'midnight' },
  { label: 'Bars', emoji: '🍸', vibe: 'After-hours friendly', accent: 'midnight' },
  { label: 'Cafe', emoji: '☕', vibe: 'Slow morning energy', accent: 'latte' },
  { label: 'Bubble Tea', emoji: '🧋', vibe: 'Sweet drink stop', accent: 'berry' },
  { label: 'Bakery', emoji: '🥐', vibe: 'Fresh pastry pull', accent: 'gold' },
  { label: 'Dessert', emoji: '🍰', vibe: 'Sweet ending', accent: 'berry' },
  { label: 'Ice Cream', emoji: '🍦', vibe: 'Cold sweet treat', accent: 'ocean' },
  { label: 'Vegan', emoji: '🥗', vibe: 'Fresh and feel-good', accent: 'garden' }
];

function getCuisineMeta(categoryText = '') {
  const normalized = String(categoryText).toLowerCase();
  const preset = CUISINE_PRESETS.find((item) => normalized.includes(item.label.toLowerCase()));
  return preset ?? { label: 'Restaurant', emoji: '🍽️', vibe: 'Worth a closer look', accent: 'midnight' };
}

function buildCuisineLabel(restaurant) {
  if (!restaurant?.categories) {
    return 'Restaurant';
  }

  const primary = restaurant.categories
    .split(',')
    .map((item) => item.trim())
    .find((item) => item && item.toLowerCase() !== 'restaurants');

  return primary || 'Restaurant';
}

function SwipeDeckCard({ restaurant, nextRestaurant, onDismiss, onLike }) {
  if (!restaurant) {
    return null;
  }

  const cuisineLabel = buildCuisineLabel(restaurant);
  const cuisineMeta = getCuisineMeta(cuisineLabel);

  return (
    <div className="swipe-deck">
      {nextRestaurant ? (
        <div className="swipe-deck__ghost">
          <div className="swipe-photo-card swipe-photo-card--ghost">
            <div className="swipe-photo-card__emoji">{getCuisineMeta(buildCuisineLabel(nextRestaurant)).emoji}</div>
            <div className="swipe-photo-card__hint">Up next</div>
          </div>
        </div>
      ) : null}

      <div className={`swipe-photo-card swipe-photo-card--${cuisineMeta.accent}`}>
        <div className="swipe-photo-card__topline">
          <span className="swipe-photo-card__badge">{cuisineLabel}</span>
          <span className="swipe-photo-card__match">★ {restaurant.stars}</span>
        </div>

        <div className="swipe-photo-card__hero">
          <div className="swipe-photo-card__emoji">{cuisineMeta.emoji}</div>
          <div className="swipe-photo-card__hero-copy">
            <div className="eyebrow eyebrow--light">{restaurant.city}, {restaurant.state}</div>
            <h2 className="swipe-photo-card__title">{restaurant.name}</h2>
            <p className="swipe-photo-card__subtitle">{cuisineMeta.vibe}</p>
          </div>
        </div>

        <div className="swipe-photo-card__footer">
          <div className="chip-row chip-row--light">
            <span className="chip chip--glass">{restaurant.review_count} reviews</span>
            <span className="chip chip--glass">{restaurant.restaurants_takeout ? 'Takeout ready' : 'Dine-in leaning'}</span>
            <span className="chip chip--glass">{restaurant.is_open ? 'Open now' : 'Closed now'}</span>
          </div>

          <p className="swipe-photo-card__address">
            {[restaurant.address, restaurant.city, restaurant.state].filter(Boolean).join(', ')}
          </p>

          <div className="swipe-photo-card__actions">
            <button className="swipe-action swipe-action--dismiss" type="button" onClick={onDismiss} aria-label="Not interested">
              ×
            </button>
            <Link className="swipe-photo-card__detail-link" to={`/businesses/${restaurant.business_id}`} target="_self">
              View details
            </Link>
            <button className="swipe-action swipe-action--like" type="button" onClick={onLike} aria-label="Interested">
              ♥
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RestaurantSearchPage() {
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState('Pizza');
  const [city, setCity] = useState('Philadelphia');
  const [nameQuery, setNameQuery] = useState('');
  const [takeoutOnly, setTakeoutOnly] = useState(true);
  const [results, setResults] = useState([]);
  const [liked, setLiked] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [error, setError] = useState('');

  const currentRestaurant = results[currentIndex] ?? null;
  const nextRestaurant = results[currentIndex + 1] ?? null;
  const remainingCount = useMemo(() => Math.max(results.length - currentIndex, 0), [results.length, currentIndex]);

  useEffect(() => {
    const incomingName = searchParams.get('name')?.trim() || '';
    if (!incomingName) {
      return;
    }

    let isMounted = true;

    async function loadByName() {
      setLoading(true);
      setError('');
      setNameQuery(incomingName);

      try {
        const data = await fetchJson(`/businesses/search-by-name?name=${encodeURIComponent(incomingName)}&limit=20`);
        if (isMounted) {
          setResults(data);
          setLiked([]);
          setRecommended([]);
          setCurrentIndex(0);
        }
      } catch (err) {
        console.error(err);
        if (isMounted) {
          setError(err.message || 'Unable to search restaurants by name.');
          setResults([]);
          setLiked([]);
          setRecommended([]);
          setCurrentIndex(0);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadByName();

    return () => {
      isMounted = false;
    };
  }, [searchParams]);

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedCategory = category.trim();
    if (!trimmedCategory) {
      setError('Pick or type a restaurant type first.');
      setResults([]);
      setLiked([]);
      setRecommended([]);
      setCurrentIndex(0);
      return;
    }

    setLoading(true);
    setError('');
    setNameQuery('');

    try {
      const params = new URLSearchParams({
        category: trimmedCategory,
        limit: '18'
      });

      if (city.trim()) {
        params.set('city', city.trim());
        params.set('state', 'PA');
      }
      if (takeoutOnly) {
        params.set('takeout', 'true');
      }

      const data = await fetchJson(`/businesses/search-by-category?${params.toString()}`);
      setResults(data);
      setLiked([]);
      setRecommended([]);
      setCurrentIndex(0);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Unable to search restaurants by category.');
      setResults([]);
      setLiked([]);
      setRecommended([]);
      setCurrentIndex(0);
    } finally {
      setLoading(false);
    }
  }

  function advanceDeck() {
    setCurrentIndex((value) => value + 1);
  }

  async function handleLikeRestaurant() {
    if (!currentRestaurant) {
      return;
    }

    setLiked((existing) => {
      if (existing.some((restaurant) => restaurant.business_id === currentRestaurant.business_id)) {
        return existing;
      }
      return [...existing, currentRestaurant];
    });

    setRecommendationLoading(true);

    try {
      const data = await fetchJson(`/businesses/${currentRestaurant.business_id}/recommendations?limit=6`);
      setRecommended((existing) => {
        const existingIds = new Set([
          ...existing.map((restaurant) => restaurant.business_id),
          ...liked.map((restaurant) => restaurant.business_id),
          currentRestaurant.business_id
        ]);

        const next = [...existing];
        for (const restaurant of data) {
          if (!existingIds.has(restaurant.business_id)) {
            next.push(restaurant);
            existingIds.add(restaurant.business_id);
          }
        }
        return next;
      });
    } catch (err) {
      console.error(err);
      setError(err.message || 'Unable to load follow-up recommendations.');
    } finally {
      setRecommendationLoading(false);
      advanceDeck();
    }
  }

  return (
    <div className="search-layout search-layout--swipe">
      <div>
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Discover by vibe</div>
              <h1 className="detail-title">Swipe through restaurant types</h1>
              <p className="section-copy">
                Start with a cuisine, then browse the results like a dating app deck. Heart the ones you would actually try and we will suggest what to taste next.
              </p>
              {nameQuery ? (
                <p className="section-copy section-copy--emphasis">
                  Showing direct name matches for <strong>{nameQuery}</strong>. You can still switch back to a cuisine-based deck below.
                </p>
              ) : null}
            </div>
          </div>

          <form className="user-form" onSubmit={handleSubmit}>
            <div className="input-shell">
              <label htmlFor="restaurant-category-search">Cuisine or restaurant type</label>
              <input
                id="restaurant-category-search"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                placeholder="Pizza, Sushi, Cafe, Vegan, Bubble Tea..."
              />
            </div>

            <div className="cuisine-preset-row">
              {CUISINE_PRESETS.map((item) => (
                <button
                  key={item.label}
                  className={`cuisine-pill ${category.trim().toLowerCase() === item.label.toLowerCase() ? 'cuisine-pill--active' : ''}`}
                  type="button"
                  onClick={() => setCategory(item.label)}
                >
                  <span>{item.emoji}</span>
                  {item.label}
                </button>
              ))}
            </div>

            <div className="search-mini-grid">
              <div className="input-shell">
                <label htmlFor="restaurant-city-search">City focus</label>
                <input
                  id="restaurant-city-search"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  placeholder="Philadelphia"
                />
              </div>

              <label className="toggle-card">
                <input
                  type="checkbox"
                  checked={takeoutOnly}
                  onChange={(event) => setTakeoutOnly(event.target.checked)}
                />
                <span className="toggle-card__label">Only show takeout-friendly spots</span>
              </label>
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Loading the deck...' : 'Build my swipe deck'}
            </button>
          </form>

          {error ? <div className="error-banner">{error}</div> : null}

          <div className="taste-summary-grid">
            <div className="taste-summary-card">
              <div className="metric-label">Cuisine</div>
              <div className="metric-value">{category || '—'}</div>
            </div>
            <div className="taste-summary-card">
              <div className="metric-label">Deck size</div>
              <div className="metric-value">{results.length}</div>
            </div>
            <div className="taste-summary-card">
              <div className="metric-label">Liked</div>
              <div className="metric-value">{liked.length}</div>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Your shortlist</div>
              <h2 className="section-title">Saved restaurants</h2>
              <p className="section-copy">
                These are the places you hearted from the deck. You can open each one for the full detail page.
              </p>
            </div>
          </div>

          {liked.length === 0 ? (
            <div className="empty-state">Hit the heart on a few cards and your shortlist will build here.</div>
          ) : (
            <div className="results-stack">
              {liked.map((restaurant) => (
                <RestaurantCard key={`liked-${restaurant.business_id}`} restaurant={restaurant} compact />
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="location-callout">
        <section className="panel panel--swipe-focus">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">Swipe deck</div>
              <h2 className="section-title">Heart it or pass</h2>
              <p className="section-copy">
                We are treating your hearts as preference signals, so the more you react, the better the next batch feels.
              </p>
            </div>
          </div>

          {loading ? <Loading /> : null}
          {!loading && results.length === 0 ? (
            <div className="empty-state">Choose a cuisine to generate a fresh deck of nearby restaurant options.</div>
          ) : null}

          {!loading && results.length > 0 ? (
            <>
              <div className="swipe-status">
                <span className="chip">{remainingCount} left in the deck</span>
                <span className="chip chip--success">{liked.length} hearts sent</span>
              </div>

              {currentRestaurant ? (
                <SwipeDeckCard
                  restaurant={currentRestaurant}
                  nextRestaurant={nextRestaurant}
                  onDismiss={advanceDeck}
                  onLike={handleLikeRestaurant}
                />
              ) : (
                <div className="empty-state">You finished this stack. Change the cuisine or city to deal a fresh set of restaurants.</div>
              )}
            </>
          ) : null}
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow eyebrow--muted">After your hearts</div>
              <h2 className="section-title">You may also like</h2>
              <p className="section-copy">
                These recommendations are generated from the restaurants you liked, so they become more tailored as you keep swiping.
              </p>
            </div>
          </div>

          {recommendationLoading ? <Loading /> : null}
          {!recommendationLoading && recommended.length === 0 ? (
            <div className="empty-state">Heart one of the cards to unlock similar restaurant picks.</div>
          ) : null}

          <div className="results-stack">
            {recommended.map((restaurant) => (
              <RestaurantCard key={`recommended-${restaurant.business_id}`} restaurant={restaurant} compact />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
