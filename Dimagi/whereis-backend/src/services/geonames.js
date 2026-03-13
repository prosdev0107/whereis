const axios = require('axios');
const { haversineKm } = require('../utils/geo');

const GEONAMES_API = 'http://api.geonames.org/searchJSON';
const USERNAME = 'dimagi';

/**
 * Internal helper — fetch raw results from the GeoNames API and normalize them.
 * @param {string} query - Place name to search for
 * @param {number} maxRows - Max results to fetch
 * @returns {Promise<Array<object>>} Normalized places (may be empty)
 */
async function fetchFromGeoNames(query, maxRows = 5) {
  const response = await axios.get(GEONAMES_API, {
    params: {
      q: query,
      maxRows,
      username: USERNAME,
      style: 'FULL',
    },
  });

  const results = response.data.geonames;
  if (!results || results.length === 0) return [];

  return results.map((r) => ({
    name: r.name,
    latitude: parseFloat(r.lat),
    longitude: parseFloat(r.lng),
    country: r.countryName || r.countryCode,
    population: parseInt(r.population) || 0,
    geonameId: r.geonameId,
  }));
}

/**
 * Search GeoNames for a place name and return the best match (by population).
 *
 * @param {string} placeName - The place name to search for
 * @returns {Promise<object|null>} Normalized location or null
 */
async function searchPlace(placeName) {
  try {
    const places = await fetchFromGeoNames(placeName, 5);
    if (places.length === 0) return null;

    // Pick the result with the largest population
    return places.reduce((a, b) => (b.population > a.population ? b : a));
  } catch (error) {
    console.error('GeoNames API error:', error.message);
    throw new Error(`Failed to look up location: ${error.message}`);
  }
}

/**
 * Search GeoNames and return multiple matches, optionally sorted.
 *
 * @param {string} query - Partial or full place name
 * @param {object} options
 * @param {number}  options.maxRows - Max results to return (default 5)
 * @param {string}  options.sort - Sort mode: 'relevance' | 'population' | 'distance'
 * @param {object}  options.lastLocation - Required for 'distance' sort: { latitude, longitude }
 * @returns {Promise<Array<object>>} Array of normalized locations
 */
async function searchPlaces(query, options = {}) {
  const { maxRows = 5, sort = 'relevance', lastLocation = null } = options;

  try {
    let places = await fetchFromGeoNames(query, maxRows);

    if (sort === 'population') {
      places.sort((a, b) => b.population - a.population);
    } else if (sort === 'distance' && lastLocation) {
      places = places.map((p) => ({
        ...p,
        distance: Math.round(
          haversineKm(lastLocation.latitude, lastLocation.longitude, p.latitude, p.longitude)
        ),
      }));
      places.sort((a, b) => a.distance - b.distance);
    }

    return places;
  } catch (error) {
    console.error('GeoNames API error:', error.message);
    throw new Error(`Failed to search locations: ${error.message}`);
  }
}

module.exports = { searchPlace, searchPlaces };
