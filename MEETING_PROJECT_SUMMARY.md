# EatAtPenn Project Summary

## Overview
EatAtPenn is a full-stack restaurant discovery and review analytics application built on top of the Yelp academic dataset. The project focuses on three core entities:

- `users`
- `business`
- `review`

The overall architecture is:

- Frontend: React single-page application
- Backend: Node.js + Express
- Database: PostgreSQL
- Data source: Yelp academic dataset

The design is intentionally straightforward: the React frontend issues HTTP requests to the Express backend, the backend runs raw SQL queries against PostgreSQL, and the results are returned as JSON and rendered into cards, maps, and profile/detail views.

## High-Level Design

### Frontend
The frontend is mounted in [webapp/frontend/src/main.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/main.jsx:1), where the app is wrapped in `BrowserRouter`. That means navigation is handled client-side using React Router rather than by full page reloads.

The main application shell lives in [webapp/frontend/src/App.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/App.jsx:30). This component is responsible for:

- Defining the frontend routes
- Tracking backend connection state
- Managing the currently signed-in user
- Reading and refreshing a saved user from `localStorage`
- Determining the "Explore <city>" shortcut using browser geolocation

### Backend
The backend is implemented in [webapp/backend/server.js](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/backend/server.js:1). It exposes REST-style `GET` routes under `/api/...`.

Important backend helpers:

- `parseInteger(...)` clamps numeric query params into safe ranges
- `parseBoolean(...)` converts strings like `true`, `1`, `yes` into booleans
- `runQuery(...)` executes SQL and standardizes JSON responses
- `badRequest(...)` and `handleServerError(...)` standardize error handling

Database connectivity is configured in [webapp/backend/db.js](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/backend/db.js:1), which creates a PostgreSQL connection pool. Environment variables are loaded from `.env` through [webapp/backend/env.js](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/backend/env.js:1).

### Database Access Pattern
This project does not use an ORM. Instead, each route contains raw SQL. That makes it easier to explain academically because every frontend feature maps very directly to:

1. a page or interaction,
2. a specific API route,
3. a SQL query,
4. a JSON response,
5. React state updates,
6. visible UI output.

## Frontend Routes
The frontend routes are defined in [webapp/frontend/src/App.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/App.jsx:258).

### `GET /`
Component: `HomePage`

Purpose:

- Landing page for restaurant discovery
- Lets the user search by city/state
- Shows featured restaurants
- Shows a map preview of those restaurants

### `GET /search`
Component: `RestaurantSearchPage`

Purpose:

- Search for restaurants by restaurant name

### `GET /search/area?city=...&state=...&takeout=...`
Component: `SearchResultsPage`

Purpose:

- Show results for an area-based restaurant search
- Show review previews inline in each card
- Show a map of matching restaurants
- Show an additional "highly rated" filtered panel

### `GET /businesses/:businessId`
Component: `BusinessDetailPage`

Purpose:

- Show one restaurant's summary information
- Show recent reviews
- Show recommended alternatives
- Show a restaurant map panel

### `GET /users`
Component: `UserSearchPage`

Purpose:

- Search for a user profile by user ID
- Preview a matching user
- Optionally sign in as that user

### `GET /users/:userId`
Component: `UserProfilePage`

Purpose:

- Show user profile metrics
- Show top reviewed city
- Show recent review activity
- Show a list of generous reviewers

## Backend API Routes
The backend routes are implemented in [webapp/backend/server.js](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/backend/server.js:69).

### Health and Diagnostics

#### `GET /api/health`
Purpose:

- Confirms the backend server is alive

Response:

- `{ ok: true }`

#### `GET /api/health/db`
Purpose:

- Confirms the backend can reach PostgreSQL
- Returns safe database diagnostics

Used by:

- `App.jsx` to show the "Backend connected/disconnected" indicator

### Business Search and Discovery

#### `GET /api/businesses/search`
Query params:

- `city`
- `state`
- `takeout`
- `limit`

Purpose:

- Search for businesses in a city/state
- Optionally require takeout support

SQL behavior:

- Filters by exact city/state match
- Optionally filters on `restaurants_takeout`
- Orders by `stars DESC`, `review_count DESC`, `name ASC`

Returns:

- `business_id`
- `name`
- `city`
- `state`
- `stars`
- `review_count`
- `is_open`
- `restaurants_takeout`

#### `GET /api/businesses/search-with-reviews`
Query params:

- `city`
- `state`
- `takeout`
- `limit`
- `reviewLimit`

Purpose:

- Search businesses by area and also attach a small preview of recent reviews

SQL behavior:

- Same business filtering as `/api/businesses/search`
- Includes `latitude AS lat` and `longitude AS lng`
- Uses a `LEFT JOIN LATERAL` to pull the most recent `reviewLimit` reviews per restaurant
- Aggregates preview reviews into a JSON array with `json_agg(json_build_object(...))`

Returns:

- business fields
- coordinates
- `reviews_preview`

Used by:

- `SearchResultsPage`

This is one of the strongest queries in the project because it combines restaurant search with nested review data in a single response.

#### `GET /api/businesses/search-by-name`
Query params:

- `name`
- `limit`

Purpose:

- Search restaurants directly by restaurant name

SQL behavior:

- Uses `ILIKE '%' || $1 || '%'`
- Ranks exact matches first
- Then prefix matches
- Then broader partial matches

Returns:

- restaurant summary fields
- coordinates
- open/takeout metadata

Used by:

- `RestaurantSearchPage`

#### `GET /api/businesses/filter`
Query params:

- `state`
- `minStars`
- `minReviews`
- `isOpen`
- `limit`

Purpose:

- Return restaurants meeting a quality threshold

SQL behavior:

- Filters by state
- Applies minimum star and review-count thresholds
- Optionally filters on open status
- Orders by review count, then stars, then name

Used by:

- `SearchResultsPage` to populate the "Highly rated restaurants" section

### Business Detail and Recommendations

#### `GET /api/businesses/:businessId`
Path params:

- `businessId`

Purpose:

- Return business summary data and aggregate review statistics

SQL behavior:

- `LEFT JOIN`s the `review` table
- Aggregates:
  - `review_rows_loaded`
  - `avg_review_stars`
  - `avg_review_useful`

Returns:

- `business_id`
- `name`
- `address`
- `city`
- `state`
- `business_stars`
- `review_count`
- `review_rows_loaded`
- `avg_review_stars`
- `avg_review_useful`

Used by:

- `BusinessDetailPage`

#### `GET /api/businesses/:businessId/reviews`
Path params:

- `businessId`

Query params:

- `limit`

Purpose:

- Return recent reviews for a business

SQL behavior:

- Joins `review` with `users`
- Sorts newest first

Returns:

- `review_id`
- `user_id`
- `name`
- `stars`
- `useful`
- `funny`
- `cool`
- `text`
- `review_date`

Used by:

- `BusinessDetailPage`

#### `GET /api/businesses/:businessId/recommendations`
Path params:

- `businessId`

Query params:

- `limit`

Purpose:

- Recommend similar restaurants

SQL behavior:

- Uses a `state_avg` CTE to compute average stars and review count for each state
- Uses a `target_business` CTE to get the selected restaurant's state and takeout preference
- Returns businesses in the same state
- Excludes the current business
- Requires the candidate business to be above the state's average stars and review count
- Requires matching takeout style

Used by:

- `BusinessDetailPage`

This route is a nice example of a more advanced SQL query using CTEs and derived comparison logic.

### Analytics

#### `GET /api/analytics/featured-restaurants`
Query params:

- `state`
- `limit`

Purpose:

- Return businesses that outperform their state averages

SQL behavior:

- Computes average stars and review counts per state
- Returns businesses whose `stars` and `review_count` are both above their state's averages

Used by:

- `HomePage`

#### `GET /api/analytics/business-distribution`
Query params:

- `state`
- `minCount`

Purpose:

- Aggregate business counts by state and takeout availability

SQL behavior:

- Groups by `state` and `restaurants_takeout`
- Applies a `HAVING COUNT(*) >= minCount`

Used by:

- Not currently used by the React UI

### User Routes

#### `GET /api/users/default`
Purpose:

- Load a hard-coded default user

Used by:

- `App.jsx` on startup when there is no saved signed-in user

#### `GET /api/users/:userId`
Path params:

- `userId`

Purpose:

- Return profile information for a single user

Returns:

- `user_id`
- `name`
- `review_count`
- `average_stars`

Used by:

- `App.jsx` to refresh saved signed-in users
- `UserSearchPage`
- `UserProfilePage`

#### `GET /api/users/:userId/top-city`
Path params:

- `userId`

Purpose:

- Find the city the user reviews most often

SQL behavior:

- Joins `review` to `business`
- Counts reviews per city
- Uses `RANK()` window function to return the highest-ranked city or tied cities

Used by:

- `UserProfilePage`

#### `GET /api/users/:userId/activity`
Path params:

- `userId`

Query params:

- `limit`

Purpose:

- Return recent restaurant review activity for a user

SQL behavior:

- Joins `users`, `review`, and `business`
- Sorts by newest review date

Returns:

- `user_id`
- `name`
- `business_id`
- `business_name`
- `city`
- `state`
- `stars`
- `review_date`

Used by:

- `UserProfilePage`

#### `GET /api/users/generous-reviewers`
Query params:

- `limit`

Purpose:

- Return users whose average rating is above the overall average business rating

SQL behavior:

- Compares each user's `average_stars` to a subquery over `AVG(b.stars)` from the `business` table

Used by:

- `UserProfilePage`

## How Information Propagates to the Page
The information flow is very direct and easy to explain:

1. The user navigates to a React route.
2. A page component mounts.
3. A `useEffect` or form handler calls `fetchJson(...)`.
4. `fetchJson(...)` sends an HTTP request to the backend.
5. Express matches the API route and runs SQL against PostgreSQL.
6. The backend returns JSON.
7. The page stores that JSON in React state with `useState`.
8. Child components render the data into cards, metrics, maps, and review panels.

### Shared API Utility
The shared request helper is [webapp/frontend/src/api.js](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/api.js:1).

It does three important things:

- prefixes requests with `http://localhost:8080/api`
- aborts slow requests after 20 seconds
- converts backend error payloads into readable messages for the UI

### App-Level State Propagation
In [webapp/frontend/src/App.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/App.jsx:30), the app manages:

- `activeUser`
- `backendStatus`
- `exploreLocation`
- sign-in popover state

How it propagates:

- `activeUser` is loaded from `localStorage` or `/api/users/default`
- it is shown in the header
- it is passed into `UserSearchPage` through `onSignIn`
- after sign-in, the app navigates to `/users/:userId`

The geolocation flow also starts in `App.jsx`:

- browser geolocation is requested
- the app tries reverse geocoding with OpenStreetMap Nominatim
- if that fails, it falls back to city centers from [webapp/frontend/src/mockData.js](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/mockData.js:369)
- the resolved city/state becomes the "Explore <city>" link in the navbar

### Home Page Flow
File: [webapp/frontend/src/pages/HomePage.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/pages/HomePage.jsx:8)

Propagation flow:

1. `HomePage` mounts
2. `useEffect` calls `/analytics/featured-restaurants?state=PA&limit=10`
3. response is stored in `featured`
4. `featured` is passed into:
   - `RestaurantCard`
   - `RestaurantMap`
5. the page renders both a horizontal featured list and a map preview

The search form on the home page does not fetch directly. Instead, it navigates to:

- `/search/area?city=...&state=...&takeout=...`

That route then triggers the real search page fetches.

### Search Results Flow
File: [webapp/frontend/src/pages/SearchResultsPage.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/pages/SearchResultsPage.jsx:12)

Propagation flow:

1. `SearchResultsPage` reads `city`, `state`, and `takeout` from the URL query string
2. on mount or whenever those params change, it runs two requests in parallel with `Promise.allSettled(...)`
3. request 1:
   - `/businesses/search-with-reviews?...`
   - populates `restaurants`
4. request 2:
   - `/businesses/filter?...`
   - populates `quality`
5. `restaurants` is rendered:
   - in a list of `RestaurantCard`s
   - in `RestaurantMap`
6. `quality` is rendered in the "Highly rated restaurants" side panel

This page is a good demonstration of multiple backend queries feeding different sections of one screen.

### Restaurant Name Search Flow
File: [webapp/frontend/src/pages/RestaurantSearchPage.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/pages/RestaurantSearchPage.jsx:6)

Propagation flow:

1. user submits a restaurant name
2. form handler calls `/businesses/search-by-name?name=...&limit=20`
3. response is stored in `results`
4. `results` is mapped into `RestaurantCard` components

### Business Detail Flow
File: [webapp/frontend/src/pages/BusinessDetailPage.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/pages/BusinessDetailPage.jsx:9)

Propagation flow:

1. `businessId` is read from the route params
2. the page sends three requests in parallel:
   - `/businesses/:businessId`
   - `/businesses/:businessId/reviews?limit=20`
   - `/businesses/:businessId/recommendations?limit=15`
3. responses are stored in:
   - `business`
   - `reviews`
   - `recommendations`
4. those state variables populate:
   - summary metrics
   - chip labels
   - recent review cards
   - recommendation cards
   - map panel

### User Search Flow
File: [webapp/frontend/src/pages/UserSearchPage.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/pages/UserSearchPage.jsx:5)

Propagation flow:

1. user enters a Yelp user ID
2. form handler calls `/users/:userId`
3. response is stored in `searchPreview`
4. preview panel renders user metadata
5. user can:
   - open the full profile page
   - sign in as that user

If the user signs in, the selected user is passed back to `App.jsx` through `onSignIn`, which updates app-level state and persists it.

### User Profile Flow
File: [webapp/frontend/src/pages/UserProfilePage.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/pages/UserProfilePage.jsx:7)

Propagation flow:

1. `userId` is read from the route params
2. the page sends four requests in parallel:
   - `/users/:userId`
   - `/users/:userId/top-city`
   - `/users/:userId/activity?limit=20`
   - `/users/generous-reviewers?limit=20`
3. responses are stored in:
   - `resolvedUser`
   - `topCity`
   - `activity`
   - `generous`
4. those values drive:
   - profile metrics
   - recent activity list
   - generous reviewers list
   - map panel

## Reusable UI Components

### `RestaurantCard`
File: [webapp/frontend/src/components/RestaurantCard.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/components/RestaurantCard.jsx:4)

Purpose:

- Render restaurant summary information
- Link to `/businesses/:businessId`
- Optionally render `reviews_preview`

This component is used by:

- `HomePage`
- `SearchResultsPage`
- `RestaurantSearchPage`
- `BusinessDetailPage`

### `ReviewCard`
File: [webapp/frontend/src/components/reviewCard.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/components/reviewCard.jsx:3)

Purpose:

- Render one review's author, stars, useful count, date, and text

Used by:

- `BusinessDetailPage`

### `RestaurantMap`
File: [webapp/frontend/src/components/RestaurantMap.jsx](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/components/RestaurantMap.jsx:15)

Purpose:

- Render a Leaflet map using restaurant coordinates
- Highlight the active restaurant
- Link out to both internal detail pages and Google Maps

Important detail:

- it only renders restaurants that contain numeric `lat` and `lng`

That means map success depends on the backend query returning coordinates.

## Important Implementation Notes

### 1. Live Data vs Mock Data
There is still a mock data file at [webapp/frontend/src/mockData.js](/Users/zacharykelly/Desktop/CIS5500/final_project/Project_Eat_Penn/webapp/frontend/src/mockData.js:320), but the live pages are primarily using the real backend through `fetchJson(...)`.

The main current live use of `mockData.js` is geolocation fallback through `getCityCenters()`.

### 2. Some Backend Routes Exist Without Current UI Usage
These routes are implemented server-side but are not currently wired into the React pages:

- `/api/analytics/business-distribution`
- `/api/test-db`

### 3. Map Data Gap
One important design detail to mention honestly in a meeting:

- `RestaurantMap` requires `lat` and `lng`
- `SearchResultsPage` works well because `/api/businesses/search-with-reviews` returns coordinates
- but some other pages pass objects that may not include coordinates

In particular:

- `/api/businesses/:businessId` does not currently return `lat/lng`
- `/api/businesses/:businessId/recommendations` does not currently return `lat/lng`
- `/api/users/:userId/activity` does not currently return `lat/lng`

So the detail-page and user-profile maps may render with limited or no markers even when the rest of the page loads correctly.

## Short Verbal Summary You Can Use
If you need a concise explanation in the meeting, you can say:

> EatAtPenn is a React and Express application backed by PostgreSQL and the Yelp dataset. The frontend is a single-page app with routes for discovery, restaurant search, business details, and user profiles. Each page issues one or more REST API calls to the Express backend, and each backend route runs raw SQL directly on the database. The JSON responses are stored in React state and then rendered into cards, maps, metrics, and review panels. The strongest examples of this are the area search page, which combines restaurant search with review previews, and the business detail page, which combines summary stats, recent reviews, and recommendation queries.
