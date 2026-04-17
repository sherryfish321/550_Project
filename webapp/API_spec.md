# EatAtPenn API Specification

This document reflects the API routes implemented for our project

---

## Route 1 - Backend health check

**Used by:** app startup status indicator  
**Method / Path:** `GET /api/health`

### Description
Returns a simple success response so the frontend can confirm the backend is up.

### Request Parameters
None.

### Query Parameters Used in SQL
None.

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| ok | boolean | Returns `true` when the server is running |

---

## Route 2 - Database health check

**Used by:** app startup status indicator  
**Method / Path:** `GET /api/health/db`

### Description
Checks whether the backend can successfully connect to PostgreSQL and returns connection diagnostics.

### Request Parameters
None.

### Query Parameters Used in SQL
None directly from the request. The route runs a diagnostic query against PostgreSQL.

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| ok | boolean | Whether the database connection succeeded |
| config | object | Safe summary of the current database configuration |
| connection | object | Database connection details when the check succeeds |
| error | string | Error message when the check fails |

---

## Route 3 - Search restaurants by city, state, and takeout preference

**Used by:** Search Results page  
**Method / Path:** `GET /api/businesses/search`

### Description
Returns restaurants in a given city and state, with an optional takeout filter.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| city | query | string | yes | City to search |
| state | query | string | yes | State abbreviation |
| takeout | query | boolean | no | If provided, limits results to matching takeout availability |
| limit | query | integer | no | Maximum number of rows to return |

### Query Parameters Used in SQL
- `city`
- `state`
- `takeout`
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| business_id | string | Business identifier |
| name | string | Restaurant name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Yelp star rating |
| review_count | integer | Number of reviews |
| is_open | integer | Open status stored as `1` or `0` |
| restaurants_takeout | boolean | Whether the business supports takeout |

---

## Route 4 - Filter restaurants by rating and review thresholds

**Used by:** Search Results page  
**Method / Path:** `GET /api/businesses/filter`

### Description
Returns restaurants in a state that meet minimum rating, review count, and optional open-now filters.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| state | query | string | yes | State abbreviation |
| minStars | query | number | no | Minimum star rating |
| minReviews | query | integer | no | Minimum review count |
| isOpen | query | boolean | no | If provided, limits results by open status |
| limit | query | integer | no | Maximum number of rows to return |

### Query Parameters Used in SQL
- `state`
- `minStars`
- `minReviews`
- `isOpen`
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| business_id | string | Business identifier |
| name | string | Restaurant name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Yelp star rating |
| review_count | integer | Number of reviews |
| is_open | integer | Open status stored as `1` or `0` |
| restaurants_takeout | boolean | Whether the business supports takeout |

---

## Route 5 - Business detail summary

**Used by:** Business Detail page  
**Method / Path:** `GET /api/businesses/:businessId`

### Description
Returns one business along with summary statistics computed from its reviews.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| businessId | path | string | yes | Business identifier |

### Query Parameters Used in SQL
- `businessId`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| business_id | string | Business identifier |
| name | string | Restaurant name |
| address | string | Street address |
| city | string | Business city |
| state | string | Business state |
| business_stars | number | Business-level Yelp star rating |
| review_count | integer | Stored review count for the business |
| review_rows_loaded | integer | Number of review rows joined for aggregation |
| avg_review_stars | number | Average star rating across joined reviews |
| avg_review_useful | number | Average useful-vote count across joined reviews |

---

## Route 6 - Recent reviews for a business

**Used by:** Business Detail page  
**Method / Path:** `GET /api/businesses/:businessId/reviews`

### Description
Returns the most recent reviews for a business, including reviewer name and vote counts.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| businessId | path | string | yes | Business identifier |
| limit | query | integer | no | Maximum number of reviews to return |

### Query Parameters Used in SQL
- `businessId`
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| review_id | string | Review identifier |
| user_id | string | Reviewer identifier |
| name | string | Reviewer name |
| stars | number | Review star rating |
| useful | integer | Useful vote count |
| funny | integer | Funny vote count |
| cool | integer | Cool vote count |
| text | string | Review text |
| review_date | string | Review date |

---

## Route 7 - Restaurant recommendations for a business

**Used by:** Business Detail page  
**Method / Path:** `GET /api/businesses/:businessId/recommendations`

### Description
Returns recommended restaurants from the same state that perform at or above state averages and match the target restaurant's takeout setting.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| businessId | path | string | yes | Business identifier |
| limit | query | integer | no | Maximum number of recommendations to return |

### Query Parameters Used in SQL
- `businessId`
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| business_id | string | Business identifier |
| name | string | Restaurant name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Yelp star rating |
| review_count | integer | Number of reviews |
| is_open | integer | Open status stored as `1` or `0` |
| restaurants_takeout | boolean | Whether the business supports takeout |

---

## Route 8 - Featured restaurants by state-level performance

**Used by:** Home page  
**Method / Path:** `GET /api/analytics/featured-restaurants`

### Description
Returns restaurants whose rating and review volume are both above their state's average.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| state | query | string | no | Optional state filter |
| limit | query | integer | no | Maximum number of rows to return |

### Query Parameters Used in SQL
- `state`
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| business_id | string | Business identifier |
| name | string | Restaurant name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Yelp star rating |
| review_count | integer | Number of reviews |
| is_open | integer | Open status stored as `1` or `0` |
| restaurants_takeout | boolean | Whether the business supports takeout |

---

## Route 9 - Resolve a default user

**Used by:** app startup and User Profile page fallback  
**Method / Path:** `GET /api/users/default`

### Description
Returns a single default user so the app can load a profile view even when no explicit user id is provided.

### Request Parameters
None.

### Query Parameters Used in SQL
None.

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| user_id | string | User identifier |
| name | string | User name |

---

## Route 10 - Top reviewed city for a user

**Used by:** User Profile page  
**Method / Path:** `GET /api/users/:userId/top-city`

### Description
Returns the user's most frequently reviewed city or cities. This route returns an array because ties are possible.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| userId | path | string | yes | User identifier |

### Query Parameters Used in SQL
- `userId`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| user_id | string | User identifier |
| city | string | Most frequently reviewed city |
| city_count | integer | Number of reviews in that city |

---

## Route 11 - Generous reviewers

**Used by:** User Profile page  
**Method / Path:** `GET /api/users/generous-reviewers`

### Description
Returns users whose average rating is above the overall average business rating in the dataset.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| limit | query | integer | no | Maximum number of rows to return |

### Query Parameters Used in SQL
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| user_id | string | User identifier |
| name | string | User name |
| total_reviews | integer | User review count |
| average_stars | number | User average star rating |

---

## Route 12 - Recent activity for a user

**Used by:** User Profile page  
**Method / Path:** `GET /api/users/:userId/activity`

### Description
Returns recent business review activity for one user.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| userId | path | string | yes | User identifier |
| limit | query | integer | no | Maximum number of rows to return |

### Query Parameters Used in SQL
- `userId`
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| user_id | string | User identifier |
| name | string | User name |
| business_id | string | Business identifier |
| business_name | string | Restaurant name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Review star rating |
| review_date | string | Review date |

---

## Route 13 - Business distribution by state and takeout status

**Used by:** backend only right now; available for analytics views  
**Method / Path:** `GET /api/analytics/business-distribution`

### Description
Returns grouped counts of businesses by state and takeout availability, with an optional minimum group size.

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| minCount | query | integer | no | Minimum count required for a group to be returned |
| state | query | string | no | Optional state filter |

### Query Parameters Used in SQL
- `minCount`
- `state`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| state | string | State abbreviation |
| restaurants_takeout | boolean | Takeout availability for the group |
| business_count | integer | Number of businesses in the group |

---

## Route 14 - Direct database timestamp test

**Used by:** backend debugging  
**Method / Path:** `GET /api/test-db`

### Description
Runs a simple database query and returns the current timestamp from PostgreSQL.

### Request Parameters
None.

### Query Parameters Used in SQL
None.

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| now | string | Current database timestamp |
