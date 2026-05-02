export const API_BASE = 'http://localhost:8080/api';
const REQUEST_TIMEOUT_MS = 20000;
const queryTimingListeners = new Set();
const optimizationReportListeners = new Set();
const activeTrackedRequests = new Map();
const optimizationListeners = new Set();
const OPTIMIZATION_REPORTS_STORAGE_KEY = 'eatatpenn-query-optimization-reports';
let lastTrackedQuery = null;
let nextTrackedRequestId = 1;
let optimizationsEnabled = true;
let optimizationReports = (() => {
  try {
    const stored = window.localStorage.getItem(OPTIMIZATION_REPORTS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (_error) {
    return [];
  }
})();

function emitQueryTimingChange() {
  const snapshot = getQueryTimingSnapshot();
  queryTimingListeners.forEach((listener) => listener(snapshot));
}

function startTrackedQuery(path) {
  const id = nextTrackedRequestId++;
  activeTrackedRequests.set(id, {
    id,
    path,
    startedAt: performance.now()
  });
  emitQueryTimingChange();
  return id;
}

function finishTrackedQuery(id, status) {
  const request = activeTrackedRequests.get(id);
  if (!request) {
    return;
  }

  activeTrackedRequests.delete(id);
  lastTrackedQuery = {
    path: request.path,
    status,
    durationMs: performance.now() - request.startedAt
  };
  emitQueryTimingChange();
}

export function getQueryTimingSnapshot() {
  return {
    activeRequests: Array.from(activeTrackedRequests.values()).sort((left, right) => left.startedAt - right.startedAt),
    lastTrackedQuery
  };
}

export function subscribeToQueryTiming(listener) {
  queryTimingListeners.add(listener);
  listener(getQueryTimingSnapshot());

  return () => {
    queryTimingListeners.delete(listener);
  };
}

function publishOptimizationReport(report) {
  optimizationReports = [report, ...optimizationReports].slice(0, 8);
  try {
    window.localStorage.setItem(OPTIMIZATION_REPORTS_STORAGE_KEY, JSON.stringify(optimizationReports));
  } catch (_error) {
    // Ignore storage write errors and keep the in-memory report list.
  }
  optimizationReportListeners.forEach((listener) => listener(optimizationReports));
}

export function getOptimizationReportsSnapshot() {
  return optimizationReports;
}

export function subscribeToOptimizationReports(listener) {
  optimizationReportListeners.add(listener);
  listener(optimizationReports);

  return () => {
    optimizationReportListeners.delete(listener);
  };
}

export async function refreshOptimizationReports() {
  try {
    const res = await fetch(`${API_BASE}/query-reports`, {
      cache: 'no-store',
      headers: {
        'x-query-optimizations-enabled': String(optimizationsEnabled)
      }
    });

    if (!res.ok) {
      return optimizationReports;
    }

    const reports = await res.json();
    if (Array.isArray(reports)) {
      optimizationReports = reports.slice(0, 8);
      try {
        window.localStorage.setItem(OPTIMIZATION_REPORTS_STORAGE_KEY, JSON.stringify(optimizationReports));
      } catch (_error) {
        // Ignore storage write errors and keep the in-memory report list.
      }
      optimizationReportListeners.forEach((listener) => listener(optimizationReports));
    }
  } catch (_error) {
    // Ignore refresh failures and preserve the latest successful local snapshot.
  }

  return optimizationReports;
}

export async function postJson(path, body, options = {}) {
  const { trackTiming = true } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const trackedQueryId = trackTiming ? startTrackedQuery(path) : null;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        'x-query-optimizations-enabled': String(optimizationsEnabled)
      },
      body: JSON.stringify(body)
    });
  } catch (err) {
    if (trackedQueryId !== null) {
      finishTrackedQuery(trackedQueryId, 'error');
    }
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Please make sure the backend is running and the database is reachable.');
    }
    throw new Error('Unable to reach the backend. Please make sure the server is running.');
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!res.ok) {
    let message = `Request failed: ${res.status}`;

    try {
      const errorPayload = await res.json();
      if (errorPayload?.error) {
        message = errorPayload.error;
      }
    } catch (_error) {
      // Ignore JSON parsing errors and keep the status-based fallback message.
    }

    if (trackedQueryId !== null) {
      finishTrackedQuery(trackedQueryId, 'error');
    }
    throw new Error(message);
  }

  const payload = await res.json();
  if (trackedQueryId !== null) {
    finishTrackedQuery(trackedQueryId, 'success');
  }
  return payload;
}

export function getOptimizationsEnabled() {
  return optimizationsEnabled;
}

export function setOptimizationsEnabled(nextValue) {
  optimizationsEnabled = Boolean(nextValue);
  optimizationListeners.forEach((listener) => listener(optimizationsEnabled));
}

export function subscribeToOptimizationMode(listener) {
  optimizationListeners.add(listener);
  listener(optimizationsEnabled);

  return () => {
    optimizationListeners.delete(listener);
  };
}

export async function fetchJson(path, options = {}) {
  const { trackTiming = true } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const trackedQueryId = trackTiming ? startTrackedQuery(path) : null;

  function captureOptimizationReport(res, status) {
    if (!trackTiming) {
      return;
    }

    const summary = res.headers.get('x-query-optimization-summary');
    if (!summary) {
      return;
    }

    const detailsHeader = res.headers.get('x-query-optimization-details') || '';
    const requestStartedAt = trackedQueryId !== null ? activeTrackedRequests.get(trackedQueryId)?.startedAt : null;

    publishOptimizationReport({
      path,
      status,
      mode: res.headers.get('x-query-optimization-mode') || (optimizationsEnabled ? 'enabled' : 'disabled'),
      summary,
      details: detailsHeader
        .split(' || ')
        .map((item) => item.trim())
        .filter(Boolean),
      durationMs: requestStartedAt ? performance.now() - requestStartedAt : null,
      capturedAt: Date.now()
    });
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'x-query-optimizations-enabled': String(optimizationsEnabled)
      }
    });
  } catch (err) {
    if (trackedQueryId !== null) {
      finishTrackedQuery(trackedQueryId, 'error');
    }
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Please make sure the backend is running and the database is reachable.');
    }
    throw new Error('Unable to reach the backend. Please make sure the server is running.');
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!res.ok) {
    captureOptimizationReport(res, 'error');
    let message = `Request failed: ${res.status}`;

    try {
      const errorPayload = await res.json();
      if (errorPayload?.error) {
        message = errorPayload.error;
      }
    } catch (_error) {
      // Ignore JSON parsing errors and keep the status-based fallback message.
    }

    if (trackedQueryId !== null) {
      finishTrackedQuery(trackedQueryId, 'error');
    }
    throw new Error(message);
  }

  captureOptimizationReport(res, 'success');
  const payload = await res.json();
  await refreshOptimizationReports();
  if (trackedQueryId !== null) {
    finishTrackedQuery(trackedQueryId, 'success');
  }
  return payload;
}
