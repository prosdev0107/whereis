import { API_BASE } from '../config';

/**
 * Search for locations by partial name with optional sorting.
 * @param {string} query - Partial place name (at least 2 chars)
 * @param {object} options
 * @param {string} options.sort - 'relevance' | 'population' | 'distance'
 * @param {string} options.email - Required for distance sort (to find last location)
 * @returns {Promise<Array<object>>} Array of matching places
 */
export async function searchLocations(query, { sort = 'relevance', email = '' } = {}) {
  const params = new URLSearchParams({ q: query, sort });

  if (sort === 'distance' && email) {
    params.set('email', email);
  }

  const res = await fetch(`${API_BASE}/search?${params.toString()}`);

  if (!res.ok) {
    throw new Error('Failed to search locations');
  }

  return res.json();
}

/**
 * Submit a location check-in.
 * @param {{ email: string, timestamp: string, location?: string, selectedPlace?: object }} data
 * @returns {Promise<object>} The created check-in record
 * @throws {Error} With user-friendly message on failure
 */
export async function submitCheckin({ email, timestamp, location, selectedPlace }) {
  const body = { email, timestamp };

  if (selectedPlace) {
    body.selectedPlace = selectedPlace;
  } else {
    body.location = location;
  }

  const res = await fetch(`${API_BASE}/checkin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (!res.ok) {
    const message = data.errors ? data.errors.join(', ') : data.error;
    throw new Error(message);
  }

  return data;
}

/**
 * Fetch paginated check-in records with optional search.
 * @param {object} options
 * @param {number} options.page - 1-based page number (default 1)
 * @param {number} options.limit - Records per page (default 15)
 * @param {string} options.search - Search term for email/location/country
 * @returns {Promise<{ data: Array, total: number, page: number, totalPages: number }>}
 */
export async function fetchCheckins({ page = 1, limit = 15, search = '' } = {}) {
  const params = new URLSearchParams({ page, limit });
  if (search) params.set('search', search);

  const res = await fetch(`${API_BASE}/checkins?${params.toString()}`);

  if (!res.ok) {
    throw new Error('Failed to fetch records');
  }

  return res.json();
}

/**
 * Fetch ALL check-in records (unpaginated).
 * Used by MapPage and similar views that need the full dataset.
 * @returns {Promise<Array<object>>}
 */
export async function fetchAllCheckins() {
  const res = await fetch(`${API_BASE}/checkins/all`);

  if (!res.ok) {
    throw new Error('Failed to fetch records');
  }

  return res.json();
}

/**
 * Get the CSV export URL.
 * @returns {string}
 */
export function getExportUrl() {
  return `${API_BASE}/checkins/export`;
}

/**
 * Fetch calculated badges/awards.
 * @returns {Promise<Array<object>>}
 */
export async function fetchBadges() {
  const res = await fetch(`${API_BASE}/badges`);

  if (!res.ok) {
    throw new Error('Failed to fetch badges');
  }

  return res.json();
}
