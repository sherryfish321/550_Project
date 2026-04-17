const API_BASE = 'http://localhost:8080/api';
const REQUEST_TIMEOUT_MS = 20000;

export async function fetchJson(path) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { signal: controller.signal });
  } catch (err) {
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

    throw new Error(message);
  }
  return res.json();
}
