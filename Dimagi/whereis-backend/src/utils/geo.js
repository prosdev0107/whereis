/**
 * Calculate the distance in kilometres between two lat/lng points
 * using the Haversine formula.
 *
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number} Distance in km
 */
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Max realistic travel speed in km/h (generous — faster than any commercial jet)
const MAX_TRAVEL_SPEED_KMH = 1200;

// Distances shorter than this (km) skip validation (geocoding variance)
const MIN_DISTANCE_THRESHOLD_KM = 1;

/**
 * Check whether travelling between two check-ins is physically possible.
 *
 * @param {object} prev  - Previous check-in { latitude, longitude, timestamp, location_name }
 * @param {number} newLat
 * @param {number} newLng
 * @param {string} newTimestamp
 * @param {string} newLocationName
 * @returns {{ valid: boolean, message?: string }}
 */
function validateTravel(prev, newLat, newLng, newTimestamp, newLocationName) {
  const distanceKm = haversineKm(prev.latitude, prev.longitude, newLat, newLng);

  // Very short distance — always allow (same city / geocoding rounding)
  if (distanceKm < MIN_DISTANCE_THRESHOLD_KM) {
    return { valid: true };
  }

  const prevTime = new Date(prev.timestamp).getTime();
  const newTime = new Date(newTimestamp).getTime();
  const diffMs = Math.abs(newTime - prevTime);
  const diffHours = diffMs / (1000 * 60 * 60);

  // Same timestamp but different location
  if (diffHours === 0) {
    return {
      valid: false,
      message: `Impossible travel: ${prev.location_name} → ${newLocationName} (${Math.round(distanceKm).toLocaleString()} km) at the same time.`,
    };
  }

  const speedKmh = distanceKm / diffHours;

  if (speedKmh > MAX_TRAVEL_SPEED_KMH) {
    // Build a human-friendly time string
    const diffMin = Math.round(diffMs / 60000);
    const timeStr = diffMin < 60
      ? `${diffMin} min`
      : `${(diffHours).toFixed(1)} hr`;

    return {
      valid: false,
      message: `Impossible travel: ${prev.location_name} → ${newLocationName} (${Math.round(distanceKm).toLocaleString()} km) in ${timeStr} would require ${Math.round(speedKmh).toLocaleString()} km/h (max ${MAX_TRAVEL_SPEED_KMH} km/h).`,
    };
  }

  return { valid: true };
}

module.exports = { haversineKm, validateTravel };
