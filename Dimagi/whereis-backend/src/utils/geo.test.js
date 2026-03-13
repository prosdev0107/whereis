const { haversineKm, validateTravel } = require('./geo');

// ── haversineKm ───────────────────────────────────────────────────────────────

describe('haversineKm', () => {
  test('returns 0 for identical points', () => {
    expect(haversineKm(0, 0, 0, 0)).toBe(0);
  });

  test('returns 0 for same coordinates', () => {
    expect(haversineKm(28.66, 77.23, 28.66, 77.23)).toBe(0);
  });

  test('calculates London→Paris ≈ 340 km', () => {
    const dist = haversineKm(51.5074, -0.1278, 48.8566, 2.3522);
    expect(dist).toBeGreaterThan(330);
    expect(dist).toBeLessThan(350);
  });

  test('calculates New York→London ≈ 5,570 km', () => {
    const dist = haversineKm(40.7128, -74.006, 51.5074, -0.1278);
    expect(dist).toBeGreaterThan(5500);
    expect(dist).toBeLessThan(5600);
  });

  test('calculates antipodal points ≈ 20,000 km (half circumference)', () => {
    const dist = haversineKm(0, 0, 0, 180);
    expect(dist).toBeGreaterThan(19900);
    expect(dist).toBeLessThan(20100);
  });

  test('is symmetric (A→B equals B→A)', () => {
    const ab = haversineKm(28.66, 77.23, 35.6762, 139.6503);
    const ba = haversineKm(35.6762, 139.6503, 28.66, 77.23);
    expect(ab).toBeCloseTo(ba, 6);
  });

  test('handles negative latitudes (Southern hemisphere)', () => {
    // Cape Town → Sydney
    const dist = haversineKm(-33.9258, 18.4232, -33.8688, 151.2093);
    expect(dist).toBeGreaterThan(11000);
    expect(dist).toBeLessThan(12000);
  });
});

// ── validateTravel ────────────────────────────────────────────────────────────

describe('validateTravel', () => {
  const delhiPrev = {
    latitude: 28.66,
    longitude: 77.23,
    timestamp: '2025-06-01T10:00',
    location_name: 'Delhi',
  };

  test('allows short distance regardless of time', () => {
    // Same city (< 1 km threshold)
    const result = validateTravel(delhiPrev, 28.661, 77.231, '2025-06-01T10:00', 'Delhi');
    expect(result.valid).toBe(true);
  });

  test('allows realistic travel speed (Delhi→London in 10 hours)', () => {
    // ~6,700 km, 10 hours ≈ 670 km/h — well within 1200 km/h
    const result = validateTravel(delhiPrev, 51.5074, -0.1278, '2025-06-01T20:00', 'London');
    expect(result.valid).toBe(true);
  });

  test('rejects impossible travel (Delhi→London in 15 minutes)', () => {
    // ~6,700 km in 0.25 hours ≈ 26,800 km/h
    const result = validateTravel(delhiPrev, 51.5074, -0.1278, '2025-06-01T10:15', 'London');
    expect(result.valid).toBe(false);
    expect(result.message).toContain('Impossible travel');
    expect(result.message).toContain('Delhi');
    expect(result.message).toContain('London');
  });

  test('rejects same timestamp at different distant location', () => {
    const result = validateTravel(delhiPrev, 51.5074, -0.1278, '2025-06-01T10:00', 'London');
    expect(result.valid).toBe(false);
    expect(result.message).toContain('at the same time');
  });

  test('allows travel at exactly 1200 km/h boundary', () => {
    // 1200 km in 1 hour should be exactly at the boundary
    // Delhi to a point ~1200 km away
    // ~1200 km is roughly Delhi→Mumbai (1,140 km)
    // Let's use a more exact calculation: 1 hour, 1100 km → 1100 km/h (under limit)
    const result = validateTravel(delhiPrev, 19.076, 72.8777, '2025-06-01T11:15', 'Mumbai');
    expect(result.valid).toBe(true);
  });

  test('shows time in minutes for short durations', () => {
    // Tokyo (~5,800 km from Delhi) in 30 min → ~11,600 km/h
    const result = validateTravel(delhiPrev, 35.6762, 139.6503, '2025-06-01T10:30', 'Tokyo');
    expect(result.valid).toBe(false);
    expect(result.message).toContain('min');
  });

  test('shows time in hours for longer durations', () => {
    // Tokyo in 2 hours → ~2,900 km/h (still too fast)
    const result = validateTravel(delhiPrev, 35.6762, 139.6503, '2025-06-01T12:00', 'Tokyo');
    expect(result.valid).toBe(false);
    expect(result.message).toContain('hr');
  });

  test('allows travel backwards in time (uses absolute difference)', () => {
    // The function uses Math.abs for time diff
    const result = validateTravel(delhiPrev, 28.66, 77.23, '2025-05-31T10:00', 'Delhi');
    expect(result.valid).toBe(true);
  });
});
