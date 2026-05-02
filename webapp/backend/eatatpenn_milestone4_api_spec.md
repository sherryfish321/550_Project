# EatAtPenn — Milestone 4 API Specification

This document defines the backend API routes for the EatAtPenn application in the format required for **CIS 5500 Milestone 4**: for each route, it includes the route functionality, request path, request parameters, query parameters used in the SQL query, and response parameters. The project guidelines ask for, for each route, a description of the functionality, request path, request parameters with types and descriptions, query parameters used in the SQL or NoSQL query, and response parameters with types and descriptions. These routes correspond to the Milestone 3 queries and support the client-side pages of the application. fileciteturn24file0turn22file0

---

## Route 1 — Search restaurants by location and takeout preference

**Description:**  
Returns restaurants matching a user-selected location and optional takeout preference. This route supports the main restaurant search flow from the Home Page to the Search Results Page.

**Method / Path:**  
`GET /api/businesses/search`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| city | query | string | yes | City to search in |
| state | query | string | yes | State abbreviation |
| takeout | query | boolean | no | Whether the user wants only takeout-enabled businesses |
| limit | query | integer | no | Maximum number of rows to return |

### Query Parameters Used in SQL
- `city`
- `state`
- `takeout`
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| business_id | string | Unique business identifier |
| name | string | Business name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Average star rating |
| review_count | integer | Number of reviews |
| is_open | boolean/integer | Open status |
| restaurants_takeout | boolean | Takeout availability |

---

## Route 2 — Filter search results by quality threshold

**Description:**  
Returns restaurants that satisfy quality thresholds such as minimum stars, minimum review count, and open status. This route supports additional filtering on the Search Results Page.

**Method / Path:**  
`GET /api/businesses/filter`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| state | query | string | yes | State abbreviation |
| minStars | query | number | no | Minimum acceptable star rating |
| minReviews | query | integer | no | Minimum acceptable review count |
| isOpen | query | boolean | no | Whether results should be limited to open businesses |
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
| business_id | string | Unique business identifier |
| name | string | Business name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Average star rating |
| review_count | integer | Number of reviews |

---

## Route 3 — Business detail summary

**Description:**  
Returns a business’s core information along with review summary statistics. This route powers the Business Detail Page header and summary section.

**Method / Path:**  
`GET /api/businesses/:businessId`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| businessId | path | string | yes | Unique business identifier |

### Query Parameters Used in SQL
- `businessId`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| business_id | string | Unique business identifier |
| name | string | Business name |
| address | string | Street address |
| city | string | Business city |
| state | string | Business state |
| business_stars | number | Business-level star rating |
| review_count | integer | Total review count |
| review_rows_loaded | integer | Number of review rows joined into the summary |
| avg_review_stars | number | Average review stars |
| avg_review_useful | number | Average useful count over reviews |

---

## Route 4 — Recent reviews for a restaurant

**Description:**  
Returns the most recent reviews for a selected restaurant, including reviewer names and review metadata. This supports the review section on the Business Detail Page.

**Method / Path:**  
`GET /api/businesses/:businessId/reviews`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| businessId | path | string | yes | Unique business identifier |
| limit | query | integer | no | Maximum number of reviews to return |

### Query Parameters Used in SQL
- `businessId`
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| review_id | string | Unique review identifier |
| user_id | string | Reviewer identifier |
| name | string | Reviewer name |
| stars | number | Review star rating |
| useful | integer | Useful vote count |
| funny | integer | Funny vote count |
| cool | integer | Cool vote count |
| text | string | Review text |
| review_date | string/date | Review date |

---

## Route 5 — Similar restaurant recommendations within the same state

**Description:**  
Returns recommended restaurants that are similar to the selected business by using same-state filtering, above-average performance thresholds, and matching takeout preference. This route powers the recommendations section on the Business Detail Page.

**Method / Path:**  
`GET /api/businesses/:businessId/recommendations`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| businessId | path | string | yes | Unique business identifier |
| limit | query | integer | no | Maximum number of recommendations to return |

### Query Parameters Used in SQL
- `businessId`
- `limit`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| business_id | string | Recommended business identifier |
| name | string | Business name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Average star rating |
| review_count | integer | Number of reviews |

---

## Route 6 — Featured restaurants that outperform state averages

**Description:**  
Returns featured restaurants whose stars and review counts exceed state-level averages. This route supports a featured or top-picks section on the Search Results Page or Home Page.

**Method / Path:**  
`GET /api/analytics/featured-restaurants`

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
| name | string | Business name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Average star rating |
| review_count | integer | Number of reviews |

---

## Route 7 — Most reviewed city for a user

**Description:**  
Returns the city or cities most frequently reviewed by a selected user. This route supports personalized user insight on the User Profile Page.

**Method / Path:**  
`GET /api/users/:userId/top-city`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| userId | path | string | yes | Unique user identifier |

### Query Parameters Used in SQL
- `userId`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| user_id | string | User identifier |
| city | string | Most frequently reviewed city |
| city_count | integer | Number of reviews associated with that city |

---

## Route 7 — User top reviewed category

**Description:**  
Identifies a reviewer’s strongest category preference in context by finding the reviewer’s top city, splitting reviewed business categories, counting category frequency, computing a city/category baseline, and ranking category candidates. This supports personalized behavior insight on the User Profile Page.

**Method / Path:**  
`GET /api/users/:userId/top-category`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| userId | path | string | yes | Unique user identifier |

### Query Parameters Used in SQL
- `userId`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| user_id | string | User identifier |
| category | string | Most frequently reviewed category |
| category_count | integer | Number of reviews associated with that category |
| avg_user_category_stars | number | User's average rating for that category |
| city_business_count | integer | Number of businesses in the user's top city with that category |
| avg_city_category_stars | number | Average business stars for that category in the user's top city |

---

## Route 8 — Reviewer rating behavior compared with business baselines

**Description:**  
Returns a profile-specific reviewer behavior insight comparing a user's review stars to each reviewed business's average star rating. This route joins reviews to businesses, computes rating deltas, splits business categories with `LATERAL UNNEST`, aggregates overall and category-level behavior, ranks categories with a window function, and labels the reviewer as Generous, Balanced, or Critical. It supports reviewer-behavior insight on the User Profile Page.

**Method / Path:**  
`GET /api/users/:userId/rating-behavior`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| userId | path | string | yes | Unique user identifier |

### Query Parameters Used in SQL
- `userId`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| user_id | string | User identifier |
| total_reviews | integer | Number of reviews included in the behavior calculation |
| avg_rating_delta | number | Average difference between user's review stars and business average stars |
| above_avg_share | number | Share of reviews above the business average |
| rating_style | string | Generous, Balanced, or Critical behavior label |
| strongest_positive_category | string | Category where the reviewer is most above baseline |
| category_review_count | integer | Number of reviews in that category |
| category_avg_rating_delta | number | Average rating delta in that category |
| category_above_avg_share | number | Share of category reviews above business average |

---

## Route 9 — User profile recent activity

**Description:**  
Returns a user’s most recent review activity, including the businesses reviewed and the dates of those reviews. This route powers the recent activity section on the User Profile Page.

**Method / Path:**  
`GET /api/users/:userId/activity`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| userId | path | string | yes | Unique user identifier |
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
| business_name | string | Business name |
| city | string | Business city |
| state | string | Business state |
| stars | number | Review star rating |
| review_date | string/date | Review date |

---

## Route 10 — Business distribution by state and takeout availability

**Description:**  
Returns counts of businesses grouped by state and takeout availability. This route supports analytics, exploration, or summary cards on the Home Page or Search Results Page.

**Method / Path:**  
`GET /api/analytics/business-distribution`

### Request Parameters

| Name | Param Type | Data Type | Required | Description |
|------|------------|-----------|----------|-------------|
| minCount | query | integer | no | Minimum count threshold for grouped results |
| state | query | string | no | Optional state filter |

### Query Parameters Used in SQL
- `minCount`
- `state`

### Response Parameters

| Name | Data Type | Description |
|------|-----------|-------------|
| state | string | State abbreviation |
| restaurants_takeout | boolean | Takeout availability group |
| business_count | integer | Number of businesses in that group |
