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
    throw new Error(`Request failed: ${res.status}`);
  }
  return res.json();
}
