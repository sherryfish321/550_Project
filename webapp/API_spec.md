# Milestone 4 API Specification — EatAtPenn

This document defines the backend API routes for Milestone 4.  
Each route includes: functionality, request path, parameters, SQL-facing inputs, and response schema.

---

## Route 1 — Search Restaurants

**Page:** Home → Search Results  
**Method:** GET  
**Path:** `/api/businesses/search`

### Description
Returns restaurants based on location and optional takeout preference.

### Request Parameters

| Name   | Type  | Required | Description |
|--------|------|----------|-------------|
| city   | query | yes | City to search |
| state  | query | yes | State abbreviation |
| takeout | query | no | Filter for takeout |
| limit  | query | no | Max results |

### SQL Parameters
- city
- state
- takeout
- limit

### Response

| Field | Type | Description |
|------|------|-------------|
| business_id | string | Business ID |
| name | string | Restaurant name |
| city | string | City |
| state | string | State |
| stars | number | Rating |
| review_count | int | Reviews |
| is_open | boolean | Open status |
| restaurants_takeout | boolean | Takeout |

---

## Route 2 — Filter Restaurants by Quality

**Page:** Search Results  
**Method:** GET  
**Path:** `/api/businesses/filter`

### Description
Returns restaurants meeting minimum rating and review thresholds.

### Request Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| state | query | yes | State |
| minStars | query | no | Minimum rating |
| minReviews | query | no | Minimum reviews |
| isOpen | query | no | Open filter |
| limit | query | no | Max results |

### SQL Parameters
- state
- minStars
- minReviews
- isOpen
- limit

### Response
Same as Route 1 (subset fields)

---

## Route 3 — Business Detail

**Page:** Business Detail  
**Method:** GET  
**Path:** `/api/businesses/:businessId`

### Description
Returns business metadata and aggregated review statistics.

### Request Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| businessId | path | yes | Business ID |

### SQL Parameters
- businessId

### Response

| Field | Type | Description |
|------|------|-------------|
| business_id | string | ID |
| name | string | Name |
| address | string | Address |
| city | string | City |
| state | string | State |
| business_stars | number | Rating |
| review_count | int | Reviews |
| avg_review_stars | number | Avg review stars |
| avg_review_useful | number | Avg useful votes |

---

## Route 4 — Business Reviews

**Page:** Business Detail  
**Method:** GET  
**Path:** `/api/businesses/:businessId/reviews`

### Description
Returns recent reviews for a business.

### Request Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| businessId | path | yes | Business ID |
| limit | query | no | Max reviews |

### SQL Parameters
- businessId
- limit

### Response

| Field | Type | Description |
|------|------|-------------|
| review_id | string | Review ID |
| user_id | string | User |
| name | string | Reviewer name |
| stars | number | Rating |
| useful | int | Useful votes |
| funny | int | Funny votes |
| cool | int | Cool votes |
| text | string | Review text |
| review_date | date | Date |

---

## Route 5 — Recommendations

**Page:** Business Detail  
**Method:** GET  
**Path:** `/api/businesses/:businessId/recommendations`

### Description
Returns similar restaurants based on state and performance above averages.

### Request Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| businessId | path | yes | Business ID |
| limit | query | no | Max results |

### SQL Parameters
- businessId
- limit

### Response
Same structure as Route 1

---

## Route 6 — Featured Restaurants (Complex)

**Page:** Home  
**Method:** GET  
**Path:** `/api/analytics/featured-restaurants`

### Description
Returns restaurants outperforming state averages.

### Request Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| state | query | no | Filter by state |
| limit | query | no | Max results |

### SQL Parameters
- state
- limit

### Response
Same structure as Route 1

---

## Route 7 — User’s Top City (Complex)

**Page:** User Profile  
**Method:** GET  
**Path:** `/api/users/:userId/top-city`

### Description
Returns the most frequently reviewed city for a user.

### Request Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| userId | path | yes | User ID |

### SQL Parameters
- userId

### Response

| Field | Type | Description |
|------|------|-------------|
| user_id | string | User ID |
| city | string | Top city |
| city_count | int | Review count |

---

## Route 8 — Generous Reviewers (Complex)

**Page:** User Profile / Analytics  
**Method:** GET  
**Path:** `/api/users/generous-reviewers`

### Description
Returns users whose ratings exceed business averages.

### Request Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| limit | query | no | Max results |

### SQL Parameters
- limit

### Response

| Field | Type | Description |
|------|------|-------------|
| user_id | string | User ID |
| name | string | Name |
| total_reviews | int | Count |

---

## Route 9 — User Activity

**Page:** User Profile  
**Method:** GET  
**Path:** `/api/users/:userId/activity`

### Description
Returns recent reviews by a user.

### Request Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| userId | path | yes | User ID |
| limit | query | no | Max results |

### SQL Parameters
- userId
- limit

### Response

| Field | Type | Description |
|------|------|-------------|
| business_id | string | Business |
| business_name | string | Name |
| city | string | City |
| state | string | State |
| stars | number | Rating |
| review_date | date | Date |

---

## Route 10 — Business Distribution

**Page:** Analytics  
**Method:** GET  
**Path:** `/api/analytics/business-distribution`

### Description
Returns counts of businesses grouped by state and takeout availability.

### Request Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| minCount | query | no | Minimum group size |
| state | query | no | Filter state |

### SQL Parameters
- minCount
- state

### Response

| Field | Type | Description |
|------|------|-------------|
| state | string | State |
| restaurants_takeout | boolean | Takeout |
| business_count | int | Count |

---

# Notes

- All endpoints return JSON
- Pagination is handled via `limit`
- IDs (`business_id`, `user_id`) come directly from the database
- Complex routes involve aggregation, ranking, or CTEs

---