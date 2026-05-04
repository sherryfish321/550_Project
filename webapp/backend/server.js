import express from 'express';
import cors from 'cors';
import { OAuth2Client } from 'google-auth-library';
import { pool, getDbDiagnostics } from './db.js';
import { getOptionalEnv } from './env.js';
import { fileURLToPath } from 'url';

const app = express();
const queryReports = [];
const googleAuthClient = new OAuth2Client();
const __filename = fileURLToPath(import.meta.url);

app.use(cors({
  exposedHeaders: [
    'X-Query-Optimizations',
    'X-Query-Optimization-Mode',
    'X-Query-Optimization-Summary',
    'X-Query-Optimization-Details'
  ]
}));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

function parseInteger(value, fallback, { min = 1, max = 100 } = {}) {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    return fallback;
  }

  return Math.min(Math.max(parsed, min), max);
}

function parseBoolean(value) {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(normalized)) {
    return true;
  }
  if (['false', '0', 'no', 'n'].includes(normalized)) {
    return false;
  }

  return undefined;
}

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

function handleServerError(res, err) {
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}

function requestWantsOptimizations(req) {
  return parseBoolean(req.get('x-query-optimizations-enabled')) !== false;
}

function buildGoogleMapsSearchUrl({ name, address, city, state }) {
  const query = [name, address, city, state].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function buildGoogleWriteReviewUrl(placeId) {
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}

function buildFrontendRedirectUrl(queryParams = {}) {
  const frontendBaseUrl = getOptionalEnv('FRONTEND_BASE_URL', 'http://localhost:5173');
  const url = new URL(frontendBaseUrl);

  Object.entries(queryParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, value);
    }
  });

  return url.toString();
}

function getCookieValue(req, name) {
  const cookieHeader = req.get('cookie');
  if (!cookieHeader) {
    return null;
  }

  const parts = cookieHeader.split(';').map((part) => part.trim());
  const cookie = parts.find((part) => part.startsWith(`${name}=`));
  if (!cookie) {
    return null;
  }

  return cookie.slice(name.length + 1);
}

function recordQueryReport(report) {
  queryReports.unshift({
    ...report,
    capturedAt: new Date().toISOString()
  });

  if (queryReports.length > 12) {
    queryReports.length = 12;
  }
}

function walkPlan(node, visit) {
  if (!node) {
    return;
  }

  visit(node);
  for (const child of node.Plans ?? []) {
    walkPlan(child, visit);
  }
}

function summarizePlan(plan) {
  const indexNames = new Set();
  const scanTypes = new Set();
  const joinTypes = new Set();
  const helperFeatures = new Set();

  walkPlan(plan, (node) => {
    const nodeType = node['Node Type'];
    const indexName = node['Index Name'];

    if (indexName) {
      indexNames.add(indexName);
    }

    if (nodeType === 'Index Scan') {
      scanTypes.add('index scan');
    }
    if (nodeType === 'Index Only Scan') {
      scanTypes.add('index-only scan');
    }
    if (nodeType === 'Bitmap Index Scan' || nodeType === 'Bitmap Heap Scan') {
      scanTypes.add('bitmap scan');
    }
    if (nodeType === 'Memoize') {
      helperFeatures.add('memoize');
    }
    if (nodeType === 'Incremental Sort') {
      helperFeatures.add('incremental sort');
    }
    if (nodeType === 'Gather' || nodeType === 'Gather Merge' || Number(node['Workers Planned'] ?? 0) > 0) {
      helperFeatures.add('parallel planning');
    }
    if (nodeType === 'Hash Join' || nodeType === 'Merge Join' || nodeType === 'Nested Loop') {
      joinTypes.add(nodeType.toLowerCase());
    }
  });

  const limitedIndexNames = Array.from(indexNames).slice(0, 3);
  const details = [];
  const namedScanFeatures = Array.from(scanTypes);
  const namedHelperFeatures = Array.from(helperFeatures);
  const cachingHelpers = namedHelperFeatures.filter((feature) => feature === 'memoize');

  if (namedScanFeatures.length > 0) {
    details.push(`Enabled index features observed: ${namedScanFeatures.join(', ')}.`);
  } else {
    details.push('Enabled index features observed: none surfaced in this execution plan.');
  }
  if (limitedIndexNames.length > 0) {
    details.push(`Referenced indexes: ${limitedIndexNames.join(', ')}${indexNames.size > limitedIndexNames.length ? ', ...' : ''}.`);
  } else {
    details.push('Referenced indexes: none named by EXPLAIN for this query.');
  }
  if (joinTypes.size > 0) {
    details.push(`Join strategies: ${Array.from(joinTypes).join(', ')}.`);
  }
  if (namedHelperFeatures.length > 0) {
    details.push(`Extra planner helpers: ${namedHelperFeatures.join(', ')}.`);
  } else {
    details.push('Extra planner helpers: none surfaced in this execution plan.');
  }
  details.push(
    cachingHelpers.length > 0
      ? `Caching-related helpers observed: ${cachingHelpers.join(', ')}.`
      : 'Caching-related helpers observed: none. Request/response caching is still bypassed with no-store headers.'
  );

  return {
    mode: 'enabled',
    summary: limitedIndexNames.length > 0
      ? `Active indexes: ${limitedIndexNames.join(', ')}${indexNames.size > limitedIndexNames.length ? ', ...' : ''}.`
      : details[0],
    details,
    indexNames: Array.from(indexNames)
  };
}

async function buildOptimizationReport(queryText, params) {
  const explainQuery = `EXPLAIN (FORMAT JSON) ${queryText}`;
  const explainResult = await pool.query(explainQuery, params);
  const explainPayload = explainResult.rows[0]?.['QUERY PLAN']?.[0];

  if (!explainPayload?.Plan) {
    return {
      mode: 'enabled',
      summary: 'Planner report unavailable for this query.',
      details: ['EXPLAIN did not return a plan payload for this request.']
    };
  }

  return summarizePlan(explainPayload.Plan);
}

async function resolveGooglePlaceLinks(restaurant) {
  const fallbackMapsUrl = buildGoogleMapsSearchUrl(restaurant);
  const googlePlacesApiKey = getOptionalEnv('GOOGLE_PLACES_API_KEY');

  if (!googlePlacesApiKey) {
    return {
      googleMapsUrl: fallbackMapsUrl,
      googleReviewUrl: null,
      placeResolved: false
    };
  }

  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': googlePlacesApiKey,
      'X-Goog-FieldMask': 'places.id,places.googleMapsUri,places.displayName,places.formattedAddress'
    },
    body: JSON.stringify({
      textQuery: [restaurant.name, restaurant.address, restaurant.city, restaurant.state].filter(Boolean).join(', ')
    })
  });

  if (!response.ok) {
    return {
      googleMapsUrl: fallbackMapsUrl,
      googleReviewUrl: null,
      placeResolved: false
    };
  }

  const payload = await response.json();
  const place = payload.places?.[0];
  if (!place?.id) {
    return {
      googleMapsUrl: fallbackMapsUrl,
      googleReviewUrl: null,
      placeResolved: false
    };
  }

  return {
    googleMapsUrl: place.googleMapsUri || fallbackMapsUrl,
    googleReviewUrl: buildGoogleWriteReviewUrl(place.id),
    placeResolved: true
  };
}

async function verifyGoogleCredentialOrThrow(credential) {
  const googleClientId = getOptionalEnv('GOOGLE_CLIENT_ID');

  if (!googleClientId) {
    const error = new Error('Google sign-in is not configured on the server.');
    error.statusCode = 503;
    throw error;
  }
  if (!credential) {
    const error = new Error('Google credential is required.');
    error.statusCode = 400;
    throw error;
  }

  const ticket = await googleAuthClient.verifyIdToken({
    idToken: credential,
    audience: googleClientId
  });
  const payload = ticket.getPayload();

  if (!payload?.sub) {
    const error = new Error('Unable to verify the Google account.');
    error.statusCode = 401;
    throw error;
  }

  return {
    google_id: payload.sub,
    email: payload.email ?? null,
    email_verified: Boolean(payload.email_verified),
    name: payload.name ?? 'Google user',
    picture: payload.picture ?? null
  };
}

async function executeWithoutIndexOptimizations(queryText, params) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL enable_indexscan = off');
    await client.query('SET LOCAL enable_bitmapscan = off');
    await client.query('SET LOCAL enable_indexonlyscan = off');
    await client.query('SET LOCAL enable_memoize = off');
    await client.query('SET LOCAL plan_cache_mode = force_custom_plan');

    const result = await client.query(queryText, params);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function runQuery(req, res, queryText, params, { single = false, notFoundMessage } = {}) {
  try {
    const startedAt = performance.now();
    const optimizationsEnabled = requestWantsOptimizations(req);
    const baselineOptimizationReport = await buildOptimizationReport(queryText, params);
    const optimizationReport = optimizationsEnabled
      ? baselineOptimizationReport
      : {
          mode: 'disabled',
          summary: baselineOptimizationReport.indexNames.length > 0
            ? `Disabled specific indexes: ${baselineOptimizationReport.indexNames.join(', ')}.`
            : 'Comparison mode disabled named planner features for this request.',
          details: [
            baselineOptimizationReport.indexNames.length > 0
              ? `Indexes bypassed in comparison mode: ${baselineOptimizationReport.indexNames.join(', ')}.`
              : 'Indexes bypassed in comparison mode: none were named by the optimizer baseline plan.',
            'Disabled planner settings: enable_indexscan, enable_bitmapscan, enable_indexonlyscan, enable_memoize.',
            'Disabled index-assisted paths: index scan, bitmap scan, index-only scan.',
            'Caching-related helpers disabled: memoize.',
            'Request/response caching bypassed: Cache-Control no-store and fetch cache no-store.'
          ],
          indexNames: baselineOptimizationReport.indexNames
        };
    const result = optimizationsEnabled
      ? await pool.query(queryText, params)
      : await executeWithoutIndexOptimizations(queryText, params);
    const durationMs = performance.now() - startedAt;

    res.set('X-Query-Optimizations', optimizationsEnabled ? 'enabled' : 'disabled');
    res.set('X-Query-Optimization-Mode', optimizationReport.mode);
    res.set('X-Query-Optimization-Summary', optimizationReport.summary);
    res.set('X-Query-Optimization-Details', optimizationReport.details.join(' || '));
    recordQueryReport({
      path: req.originalUrl,
      status: 'success',
      mode: optimizationReport.mode,
      summary: optimizationReport.summary,
      details: optimizationReport.details,
      durationMs
    });
    if (single) {
      if (result.rows.length === 0) {
        return res.status(404).json({ error: notFoundMessage ?? 'Resource not found' });
      }
      return res.json(result.rows[0]);
    }

    return res.json(result.rows);
  } catch (err) {
    recordQueryReport({
      path: req.originalUrl,
      status: 'error',
      mode: requestWantsOptimizations(req) ? 'enabled' : 'disabled',
      summary: 'The query failed before a complete optimization report could be returned.',
      details: [err.message],
      durationMs: null
    });
    return handleServerError(res, err);
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/health/db', async (_req, res) => {
  const diagnostics = await getDbDiagnostics();

  if (!diagnostics.ok) {
    return res.status(500).json(diagnostics);
  }

  return res.json(diagnostics);
});

app.get('/api/query-reports', (_req, res) => {
  res.json(queryReports);
});

app.post('/api/auth/google', async (req, res) => {
  try {
    const profile = await verifyGoogleCredentialOrThrow(req.body?.credential);
    return res.json(profile);
  } catch (error) {
    console.error(error);
    return res.status(error.statusCode || 401).json({ error: error.message || 'Invalid Google sign-in token.' });
  }
});

app.post('/api/auth/google/redirect', async (req, res) => {
  try {
    const csrfCookie = getCookieValue(req, 'g_csrf_token');
    const csrfBody = req.body?.g_csrf_token;

    if ((csrfCookie || csrfBody) && csrfCookie !== csrfBody) {
      return res.redirect(buildFrontendRedirectUrl({
        google_auth_error: 'Google CSRF validation failed.'
      }));
    }

    const profile = await verifyGoogleCredentialOrThrow(req.body?.credential);
    const encodedProfile = Buffer.from(JSON.stringify(profile)).toString('base64');

    return res.redirect(buildFrontendRedirectUrl({
      google_auth: encodedProfile
    }));
  } catch (error) {
    console.error(error);
    return res.redirect(buildFrontendRedirectUrl({
      google_auth_error: error.message || 'Google sign-in failed.'
    }));
  }
});

app.get('/api/businesses/search', async (req, res) => {
  const city = req.query.city?.trim();
  const state = req.query.state?.trim()?.toUpperCase();
  const takeout = parseBoolean(req.query.takeout);
  const limit = parseInteger(req.query.limit, 20);

  if (!city && !state) {
    return badRequest(res, 'At least one of "city" or "state" is required.');
  }

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude AS lat,
      b.longitude AS lng,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    FROM business AS b
    WHERE ($1::text IS NULL OR LOWER(b.city) = LOWER($1))
      AND ($2::text IS NULL OR UPPER(b.state) = UPPER($2))
      AND ($3::boolean IS NULL OR b.restaurants_takeout = $3::boolean)
    ORDER BY b.stars DESC, b.review_count DESC, b.name ASC
    LIMIT $4
  `;

  return runQuery(req, res, queryText, [city ?? null, state ?? null, takeout ?? null, limit]);
});

app.get('/api/businesses/search-with-reviews', async (req, res) => {
  const city = req.query.city?.trim();
  const state = req.query.state?.trim()?.toUpperCase();
  const takeout = parseBoolean(req.query.takeout);
  const limit = parseInteger(req.query.limit, 10);
  const reviewLimit = parseInteger(req.query.reviewLimit, 3, { min: 1, max: 5 });

  if (!city) {
    return badRequest(res, 'Query parameter "city" is required.');
  }
  if (!state) {
    return badRequest(res, 'Query parameter "state" is required.');
  }

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude AS lat,
      b.longitude AS lng,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout,
      COALESCE(
        json_agg(
          json_build_object(
            'review_id', rr.review_id,
            'user_id', rr.user_id,
            'name', rr.name,
            'stars', rr.stars,
            'useful', rr.useful,
            'text', rr.text,
            'review_date', rr.review_date
          )
          ORDER BY rr.review_date DESC, rr.review_id ASC
        ) FILTER (WHERE rr.review_id IS NOT NULL),
        '[]'::json
      ) AS reviews_preview
    FROM business AS b
    LEFT JOIN LATERAL (
      SELECT
        r.review_id,
        r.user_id,
        u.name,
        r.stars,
        r.useful,
        r.text,
        r.review_date
      FROM review AS r
      JOIN users AS u
        ON u.user_id = r.user_id
      WHERE r.business_id = b.business_id
      ORDER BY r.review_date DESC, r.review_id ASC
      LIMIT $5
    ) AS rr
      ON true
    WHERE LOWER(b.city) = LOWER($1)
      AND UPPER(b.state) = UPPER($2)
      AND ($3::boolean IS NULL OR b.restaurants_takeout = $3::boolean)
    GROUP BY
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude,
      b.longitude,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    ORDER BY b.stars DESC, b.review_count DESC, b.name ASC
    LIMIT $4
  `;

  return runQuery(req, res, queryText, [city, state, takeout ?? null, limit, reviewLimit]);
});

app.get('/api/businesses/search-by-name', async (req, res) => {
  const name = req.query.name?.trim();
  const limit = parseInteger(req.query.limit, 20);

  if (!name) {
    return badRequest(res, 'Query parameter "name" is required.');
  }

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude AS lat,
      b.longitude AS lng,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    FROM business AS b
    WHERE b.name ILIKE '%' || $1 || '%'
    ORDER BY
      CASE
        WHEN LOWER(b.name) = LOWER($1) THEN 0
        WHEN LOWER(b.name) LIKE LOWER($1) || '%' THEN 1
        ELSE 2
      END,
      b.review_count DESC,
      b.stars DESC,
      b.name ASC
    LIMIT $2
  `;

  return runQuery(req, res, queryText, [name, limit]);
});

app.get('/api/businesses/search-by-category', async (req, res) => {
  const category = req.query.category?.trim();
  const city = req.query.city?.trim();
  const state = req.query.state?.trim()?.toUpperCase();
  const takeout = parseBoolean(req.query.takeout);
  const limit = parseInteger(req.query.limit, 20);

  if (!category) {
    return badRequest(res, 'Query parameter "category" is required.');
  }

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude AS lat,
      b.longitude AS lng,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout,
      b.categories
    FROM business AS b
    WHERE b.categories ILIKE '%' || $1 || '%'
      AND ($2::text IS NULL OR LOWER(b.city) = LOWER($2))
      AND ($3::text IS NULL OR UPPER(b.state) = UPPER($3))
      AND ($4::boolean IS NULL OR b.restaurants_takeout = $4::boolean)
    ORDER BY
      CASE
        WHEN b.categories ILIKE $1 || ',%' THEN 0
        WHEN b.categories ILIKE '%,' || $1 || ',%' THEN 1
        ELSE 2
      END,
      b.stars DESC,
      b.review_count DESC,
      b.name ASC
    LIMIT $5
  `;

  return runQuery(req, res, queryText, [category, city ?? null, state ?? null, takeout ?? null, limit]);
});

app.get('/api/businesses/filter', async (req, res) => {
  const state = req.query.state?.trim()?.toUpperCase();
  const minStars = req.query.minStars !== undefined ? Number.parseFloat(req.query.minStars) : 0;
  const minReviews = parseInteger(req.query.minReviews, 0, { min: 0, max: 1000000 });
  const isOpen = parseBoolean(req.query.isOpen);
  const limit = parseInteger(req.query.limit, 20);

  if (!state) {
    return badRequest(res, 'Query parameter "state" is required.');
  }
  if (Number.isNaN(minStars)) {
    return badRequest(res, 'Query parameter "minStars" must be a number.');
  }

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude AS lat,
      b.longitude AS lng,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    FROM business AS b
    WHERE UPPER(b.state) = UPPER($1)
      AND b.stars >= $2
      AND b.review_count >= $3
      AND (
        $4::boolean IS NULL
        OR b.is_open = CASE
          WHEN $4::boolean THEN 1
          ELSE 0
        END
      )
    ORDER BY b.review_count DESC, b.stars DESC, b.name ASC
    LIMIT $5
  `;

  return runQuery(req, res, queryText, [state, minStars, minReviews, isOpen ?? null, limit]);
});

app.get('/api/businesses/:businessId', async (req, res) => {
  const { businessId } = req.params;

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude AS lat,
      b.longitude AS lng,
      b.stars AS business_stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout,
      COUNT(r.review_id)::int AS review_rows_loaded,
      COALESCE(ROUND(AVG(r.stars)::numeric, 2), 0)::float AS avg_review_stars,
      COALESCE(ROUND(AVG(r.useful)::numeric, 2), 0)::float AS avg_review_useful
    FROM business AS b
    LEFT JOIN review AS r
      ON r.business_id = b.business_id
    WHERE b.business_id = $1
    GROUP BY
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude,
      b.longitude,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
  `;

  return runQuery(req, res, queryText, [businessId], {
    single: true,
    notFoundMessage: 'Business not found'
  });
});

app.get('/api/businesses/:businessId/reviews', async (req, res) => {
  const { businessId } = req.params;
  const limit = parseInteger(req.query.limit, 20);

  const queryText = `
    SELECT
      r.review_id,
      r.user_id,
      u.name,
      r.stars,
      r.useful,
      r.funny,
      r.cool,
      r.text,
      r.review_date
    FROM review AS r
    JOIN users AS u
      ON u.user_id = r.user_id
    WHERE r.business_id = $1
    ORDER BY r.review_date DESC, r.review_id ASC
    LIMIT $2
  `;

  return runQuery(req, res, queryText, [businessId, limit]);
});

app.get('/api/businesses/:businessId/recommendations', async (req, res) => {
  const { businessId } = req.params;
  const limit = parseInteger(req.query.limit, 15);

  const queryText = `
    WITH state_avg AS (
      SELECT
        state,
        AVG(stars) AS avg_state_stars,
        AVG(review_count) AS avg_state_review_count
      FROM business
      GROUP BY state
    ),
    target_business AS (
      SELECT
        business_id,
        state,
        restaurants_takeout
      FROM business
      WHERE business_id = $1
    )
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude AS lat,
      b.longitude AS lng,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    FROM business AS b
    JOIN target_business AS tb
      ON b.state = tb.state
    JOIN state_avg AS sa
      ON sa.state = b.state
    WHERE b.business_id <> tb.business_id
      AND b.stars >= sa.avg_state_stars
      AND b.review_count >= sa.avg_state_review_count
      AND b.restaurants_takeout IS NOT DISTINCT FROM tb.restaurants_takeout
    ORDER BY b.stars DESC, b.review_count DESC, b.name ASC
    LIMIT $2
  `;

  return runQuery(req, res, queryText, [businessId, limit]);
});

app.get('/api/analytics/featured-restaurants', async (req, res) => {
  const state = req.query.state?.trim()?.toUpperCase();
  const limit = parseInteger(req.query.limit, 10);

  const queryText = `
    WITH state_stats AS (
      SELECT
        b.state,
        AVG(b.stars) AS avg_state_stars,
        AVG(b.review_count) AS avg_state_reviews
      FROM business AS b
      GROUP BY b.state
    )
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.latitude AS lat,
      b.longitude AS lng,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    FROM business AS b
    JOIN state_stats AS s
      ON b.state = s.state
    WHERE ($1::text IS NULL OR UPPER(b.state) = UPPER($1))
      AND b.stars > s.avg_state_stars
      AND b.review_count > s.avg_state_reviews
    ORDER BY b.state ASC, b.stars DESC, b.review_count DESC, b.name ASC
    LIMIT $2
  `;

  return runQuery(req, res, queryText, [state ?? null, limit]);
});

app.get('/api/businesses/:businessId/google-links', async (req, res) => {
  const { businessId } = req.params;

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state
    FROM business AS b
    WHERE b.business_id = $1
  `;

  try {
    const result = await pool.query(queryText, [businessId]);
    const restaurant = result.rows[0];

    if (!restaurant) {
      return res.status(404).json({ error: 'Business not found' });
    }

    const links = await resolveGooglePlaceLinks(restaurant);
    return res.json(links);
  } catch (error) {
    return handleServerError(res, error);
  }
});

app.get('/api/users/:userId/top-city', async (req, res) => {
  const { userId } = req.params;

  const queryText = `
    WITH user_business_cities AS (
      SELECT
        r.user_id,
        b.city,
        COUNT(*)::int AS city_count
      FROM review AS r
      JOIN business AS b
        ON r.business_id = b.business_id
      WHERE r.user_id = $1
      GROUP BY r.user_id, b.city
    ),
    ranked_cities AS (
      SELECT
        user_id,
        city,
        city_count,
        RANK() OVER (
          PARTITION BY user_id
          ORDER BY city_count DESC, city
        ) AS city_rank
      FROM user_business_cities
    )
    SELECT
      user_id,
      city,
      city_count
    FROM ranked_cities
    WHERE city_rank = 1
  `;

  return runQuery(req, res, queryText, [userId]);
});

app.get('/api/users/:userId/top-category', async (req, res) => {
  const { userId } = req.params;

  const queryText = `
    WITH target_user_reviews AS (
      SELECT
        r.user_id,
        r.business_id,
        r.stars AS user_review_stars,
        b.city,
        b.state,
        b.categories
      FROM review AS r
      JOIN business AS b
        ON r.business_id = b.business_id
      WHERE r.user_id = $1
    ),
    top_user_city AS (
      SELECT
        user_id,
        city,
        state,
        COUNT(*) AS city_review_count
      FROM target_user_reviews
      GROUP BY user_id, city, state
      ORDER BY city_review_count DESC, city ASC, state ASC
      LIMIT 1
    ),
    user_business_categories AS (
      SELECT
        tur.user_id,
        TRIM(category_item) AS category,
        COUNT(*)::int AS category_count,
        ROUND(AVG(tur.user_review_stars)::numeric, 2)::float AS avg_user_category_stars
      FROM target_user_reviews AS tur,
      LATERAL UNNEST(STRING_TO_ARRAY(tur.categories, ',')) AS category_item
      WHERE TRIM(category_item) <> ''
        AND LOWER(TRIM(category_item)) <> 'restaurants'
      GROUP BY tur.user_id, TRIM(category_item)
    ),
    city_category_baseline AS (
      SELECT
        tuc.city,
        tuc.state,
        TRIM(category_item) AS category,
        COUNT(DISTINCT b.business_id)::int AS city_business_count,
        ROUND(AVG(b.stars)::numeric, 2)::float AS avg_city_category_stars
      FROM top_user_city AS tuc
      JOIN business AS b
        ON LOWER(b.city) = LOWER(tuc.city)
       AND UPPER(b.state) = UPPER(tuc.state),
      LATERAL UNNEST(STRING_TO_ARRAY(b.categories, ',')) AS category_item
      WHERE TRIM(category_item) <> ''
        AND LOWER(TRIM(category_item)) <> 'restaurants'
      GROUP BY tuc.city, tuc.state, TRIM(category_item)
    ),
    ranked_categories AS (
      SELECT
        ubc.user_id,
        ubc.category,
        ubc.category_count,
        ubc.avg_user_category_stars,
        COALESCE(ccb.city_business_count, 0) AS city_business_count,
        ccb.avg_city_category_stars,
        RANK() OVER (
          PARTITION BY ubc.user_id
          ORDER BY
            ubc.category_count DESC,
            (ubc.avg_user_category_stars - COALESCE(ccb.avg_city_category_stars, 0)) DESC,
            ubc.category ASC
        ) AS category_rank
      FROM user_business_categories AS ubc
      LEFT JOIN city_category_baseline AS ccb
        ON LOWER(ccb.category) = LOWER(ubc.category)
    )
    SELECT
      user_id,
      category,
      category_count,
      avg_user_category_stars,
      city_business_count,
      avg_city_category_stars
    FROM ranked_categories
    WHERE category_rank = 1
  `;

  return runQuery(req, res, queryText, [userId]);
});

app.get('/api/users/:userId/rating-behavior', async (req, res) => {
  const { userId } = req.params;

  const queryText = `
    WITH target_reviews AS (
      SELECT
        r.user_id,
        r.review_id,
        r.business_id,
        r.stars AS review_stars,
        b.stars AS business_avg_stars,
        b.city,
        b.state,
        b.categories,
        (r.stars - b.stars) AS rating_delta
      FROM review AS r
      JOIN business AS b
        ON r.business_id = b.business_id
      WHERE r.user_id = $1
    ),
    target_city AS (
      SELECT
        city,
        state,
        COUNT(*) AS city_review_count
      FROM target_reviews
      GROUP BY city, state
      ORDER BY city_review_count DESC, city ASC, state ASC
      LIMIT 1
    ),
    target_category_behavior AS (
      SELECT
        tr.user_id,
        TRIM(category_item) AS category,
        COUNT(*)::int AS review_count,
        AVG(tr.rating_delta) AS avg_rating_delta,
        AVG(CASE WHEN tr.rating_delta > 0 THEN 1 ELSE 0 END) AS above_avg_share
      FROM target_reviews AS tr,
      LATERAL UNNEST(STRING_TO_ARRAY(tr.categories, ',')) AS category_item
      WHERE TRIM(category_item) <> ''
        AND LOWER(TRIM(category_item)) <> 'restaurants'
      GROUP BY tr.user_id, TRIM(category_item)
    ),
    target_focus_category AS (
      SELECT
        user_id,
        category,
        review_count,
        avg_rating_delta,
        above_avg_share,
        RANK() OVER (
          PARTITION BY user_id
          ORDER BY above_avg_share DESC, review_count DESC, avg_rating_delta DESC, category ASC
        ) AS category_rank
      FROM target_category_behavior
    ),
    focus_businesses AS (
      SELECT
        b.business_id,
        b.stars AS business_avg_stars
      FROM target_city AS tc
      JOIN business AS b
        ON LOWER(b.city) = LOWER(tc.city)
       AND UPPER(b.state) = UPPER(tc.state)
      JOIN target_focus_category AS tfc
        ON tfc.category_rank = 1
      CROSS JOIN LATERAL UNNEST(STRING_TO_ARRAY(b.categories, ',')) AS category_item
      WHERE LOWER(TRIM(category_item)) = LOWER(tfc.category)
    ),
    focus_business_baselines AS (
      SELECT
        fb.business_id,
        fb.business_avg_stars,
        COUNT(r.review_id)::int AS business_review_rows,
        AVG(r.stars) AS observed_business_avg_stars
      FROM focus_businesses AS fb
      JOIN review AS r
        ON r.business_id = fb.business_id
      GROUP BY fb.business_id, fb.business_avg_stars
    ),
    cohort_review_behavior AS (
      SELECT
        r.user_id,
        COUNT(*)::int AS total_reviews,
        AVG(r.stars - fbb.business_avg_stars) AS avg_rating_delta,
        AVG(CASE WHEN r.stars > fbb.business_avg_stars THEN 1 ELSE 0 END) AS above_avg_share,
        SUM(fbb.business_review_rows)::bigint AS compared_business_review_rows
      FROM focus_business_baselines AS fbb
      JOIN review AS r
        ON r.business_id = fbb.business_id
      GROUP BY r.user_id
      HAVING COUNT(*) > 0
    ),
    ranked_cohort AS (
      SELECT
        crb.*,
        COUNT(*) OVER ()::int AS cohort_size,
        CUME_DIST() OVER (
          ORDER BY crb.above_avg_share ASC, crb.avg_rating_delta ASC, crb.total_reviews ASC
        ) AS cohort_percentile
      FROM cohort_review_behavior AS crb
    )
    SELECT
      rc.user_id,
      rc.total_reviews,
      ROUND(rc.avg_rating_delta::numeric, 2)::float AS avg_rating_delta,
      ROUND(rc.above_avg_share::numeric, 2)::float AS above_avg_share,
      CASE
        WHEN rc.cohort_percentile >= 0.75 THEN 'Generous'
        WHEN rc.cohort_percentile <= 0.25 THEN 'Critical'
        ELSE 'Balanced'
      END AS rating_style,
      tfc.category AS strongest_positive_category,
      tfc.review_count AS category_review_count,
      ROUND(tfc.avg_rating_delta::numeric, 2)::float AS category_avg_rating_delta,
      ROUND(tfc.above_avg_share::numeric, 2)::float AS category_above_avg_share,
      rc.cohort_size,
      ROUND(rc.cohort_percentile::numeric, 2)::float AS cohort_percentile,
      rc.compared_business_review_rows
    FROM ranked_cohort AS rc
    JOIN target_focus_category AS tfc
      ON tfc.user_id = rc.user_id
     AND tfc.category_rank = 1
    WHERE rc.user_id = $1
  `;

  return runQuery(req, res, queryText, [userId], {
    single: true,
    notFoundMessage: 'Rating behavior not found'
  });
});

app.get('/api/users/default', async (req, res) => {
  const queryText = `
    SELECT
      u.user_id,
      u.name
    FROM users AS u
    WHERE TRIM(u.user_id) = $1
  `;

  return runQuery(req, res, queryText, ['pb4r35GQnVCsfM8My6IHJw'], {
    single: true,
    notFoundMessage: 'Default user not found'
  });
});

app.get('/api/users/:userId', async (req, res) => {
  const { userId } = req.params;

  const queryText = `
    SELECT
      u.user_id,
      u.name,
      u.review_count::int AS review_count,
      u.average_stars
    FROM users AS u
    WHERE LOWER(TRIM(u.user_id)) = LOWER(TRIM($1))
  `;

  return runQuery(req, res, queryText, [userId], {
    single: true,
    notFoundMessage: 'User not found'
  });
});

app.get('/api/users/:userId/activity', async (req, res) => {
  const { userId } = req.params;
  const limit = parseInteger(req.query.limit, 20, { min: 1, max: 500 });
  const startDate = req.query.startDate?.trim();
  const endDate = req.query.endDate?.trim();

  const queryText = `
    SELECT
      u.user_id,
      u.name,
      r.business_id,
      b.name AS business_name,
      b.city,
      b.state,
      r.stars,
      r.review_date
    FROM users AS u
    JOIN review AS r
      ON u.user_id = r.user_id
    JOIN business AS b
      ON r.business_id = b.business_id
    WHERE u.user_id = $1
      AND ($3::date IS NULL OR r.review_date >= $3::date)
      AND ($4::date IS NULL OR r.review_date < $4::date)
    ORDER BY r.review_date DESC, r.review_id ASC
    LIMIT $2
  `;

  return runQuery(req, res, queryText, [userId, limit, startDate || null, endDate || null]);
});

app.get('/api/users/:userId/taste-profile', async (req, res) => {
  const { userId } = req.params;

  const queryText = `
    SELECT
      COUNT(*)::int AS activity_count,
      ROUND(AVG(r.stars)::numeric, 2)::float AS avg_stars_given,
      COUNT(*) FILTER (WHERE b.restaurants_takeout = true)::int AS takeout_reviews,
      COUNT(*) FILTER (WHERE b.is_open = 1)::int AS open_spot_reviews
    FROM review AS r
    JOIN business AS b
      ON b.business_id = r.business_id
    WHERE r.user_id = $1
  `;

  return runQuery(req, res, queryText, [userId], {
    single: true,
    notFoundMessage: 'Taste profile not found'
  });
});

app.get('/api/users/:userId/recommendations', async (req, res) => {
  const { userId } = req.params;
  const limit = parseInteger(req.query.limit, 10);

  const queryText = `
    WITH top_city AS (
      SELECT
        b.city,
        b.state,
        COUNT(*) AS city_count
      FROM review AS r
      JOIN business AS b
        ON b.business_id = r.business_id
      WHERE r.user_id = $1
      GROUP BY b.city, b.state
      ORDER BY city_count DESC, b.city ASC
      LIMIT 1
    ),
    reviewed_businesses AS (
      SELECT DISTINCT r.business_id
      FROM review AS r
      WHERE r.user_id = $1
    )
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    FROM business AS b
    JOIN top_city AS tc
      ON b.city = tc.city
     AND b.state = tc.state
    LEFT JOIN reviewed_businesses AS rb
      ON rb.business_id = b.business_id
    WHERE rb.business_id IS NULL
      AND b.review_count >= 25
    ORDER BY b.stars DESC, b.review_count DESC, b.name ASC
    LIMIT $2
  `;

  return runQuery(req, res, queryText, [userId, limit]);
});

app.get('/api/analytics/business-distribution', async (req, res) => {
  const minCount = parseInteger(req.query.minCount, 20, { min: 0, max: 1000000 });
  const state = req.query.state?.trim()?.toUpperCase();

  const queryText = `
    SELECT
      b.state,
      b.restaurants_takeout,
      COUNT(*)::int AS business_count
    FROM business AS b
    WHERE ($1::text IS NULL OR UPPER(b.state) = UPPER($1))
    GROUP BY b.state, b.restaurants_takeout
    HAVING COUNT(*) >= $2
    ORDER BY b.state ASC, business_count DESC
  `;

  return runQuery(req, res, queryText, [state ?? null, minCount]);
});

app.get('/api/analytics/philadelphia-most-reviewed', async (req, res) => {
  const limit = parseInteger(req.query.limit, 10);

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    FROM business AS b
    WHERE LOWER(TRIM(b.city)) = 'philadelphia'
      AND UPPER(TRIM(b.state)) = 'PA'
    ORDER BY b.review_count DESC, b.stars DESC, b.name ASC
    LIMIT $1
  `;

  return runQuery(req, res, queryText, [limit]);
});

app.get('/api/analytics/philadelphia-top-rated', async (req, res) => {
  const limit = parseInteger(req.query.limit, 10);
  const minReviews = parseInteger(req.query.minReviews, 50, { min: 1, max: 1000000 });

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.city,
      b.state,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    FROM business AS b
    WHERE LOWER(TRIM(b.city)) = 'philadelphia'
      AND UPPER(TRIM(b.state)) = 'PA'
      AND b.review_count >= $2
    ORDER BY b.stars DESC, b.review_count DESC, b.name ASC
    LIMIT $1
  `;

  return runQuery(req, res, queryText, [limit, minReviews]);
});

app.get('/api/analytics/philadelphia-takeout', async (req, res) => {
  const limit = parseInteger(req.query.limit, 10);

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout
    FROM business AS b
    WHERE LOWER(TRIM(b.city)) = 'philadelphia'
      AND UPPER(TRIM(b.state)) = 'PA'
      AND b.restaurants_takeout = true
      AND b.review_count >= 25
    ORDER BY b.stars DESC, b.review_count DESC, b.name ASC
    LIMIT $1
  `;

  return runQuery(req, res, queryText, [limit]);
});

app.get('/api/analytics/upenn-nearby', async (req, res) => {
  const limit = parseInteger(req.query.limit, 10);

  const queryText = `
    SELECT
      b.business_id,
      b.name,
      b.address,
      b.city,
      b.state,
      b.stars,
      b.review_count,
      b.is_open,
      b.restaurants_takeout,
      ROUND(
        SQRT(
          POWER(b.latitude - 39.9522, 2) +
          POWER(b.longitude - (-75.1932), 2)
        )::numeric,
        4
      )::float AS campus_distance
    FROM business AS b
    WHERE LOWER(TRIM(b.city)) = 'philadelphia'
      AND UPPER(TRIM(b.state)) = 'PA'
      AND b.latitude IS NOT NULL
      AND b.longitude IS NOT NULL
    ORDER BY campus_distance ASC, b.stars DESC, b.review_count DESC, b.name ASC
    LIMIT $1
  `;

  return runQuery(req, res, queryText, [limit]);
});

app.get('/api/test-db', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW();');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB failed' });
  }
});

const PORT = Number(getOptionalEnv('PORT', '8080'));

export { app, buildGoogleMapsSearchUrl, buildGoogleWriteReviewUrl, getCookieValue, requestWantsOptimizations, resolveGooglePlaceLinks, summarizePlan };

if (process.argv[1] === __filename) {
  app.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);

    const diagnostics = await getDbDiagnostics();
    if (diagnostics.ok) {
      console.log('Database connection established:', diagnostics.connection);
    } else {
      console.error('Database connection failed:', diagnostics.error);
      console.error('Database config summary:', diagnostics.config);
    }
  });
}
