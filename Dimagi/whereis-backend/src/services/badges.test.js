// Mock the checkinRepository before importing badges
jest.mock('../db/checkinRepository', () => ({
  findAllByEmailOrdered: jest.fn(),
}));

const checkinRepo = require('../db/checkinRepository');
const { calculateBadges } = require('./badges');

// Helper to build a checkin object
function checkin(email, location, country, lat, lng, timestamp) {
  return { email, location_name: location, country, latitude: lat, longitude: lng, timestamp };
}

describe('calculateBadges', () => {
  test('returns empty array when no checkins', () => {
    checkinRepo.findAllByEmailOrdered.mockReturnValue([]);
    expect(calculateBadges()).toEqual([]);
  });

  test('returns 7 badge objects', () => {
    checkinRepo.findAllByEmailOrdered.mockReturnValue([
      checkin('a@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-01T10:00'),
    ]);
    const badges = calculateBadges();
    expect(badges).toHaveLength(7);
    expect(badges.map((b) => b.id)).toEqual([
      'globe-trotter', 'homebody', 'sprint-runner',
      'world-traveler', 'frequent-flyer', 'early-bird', 'night-owl',
    ]);
  });

  test('Globe Trotter — awarded to user with most total distance', () => {
    checkinRepo.findAllByEmailOrdered.mockReturnValue([
      // Alice: Boston → London (~5,500 km)
      checkin('alice@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-01T10:00'),
      checkin('alice@d.com', 'London', 'UK', 51.51, -0.13, '2025-01-02T10:00'),
      // Bob: stays home
      checkin('bob@d.com', 'Delhi', 'IN', 28.66, 77.23, '2025-01-01T10:00'),
      checkin('bob@d.com', 'Delhi', 'IN', 28.66, 77.23, '2025-01-02T10:00'),
    ]);
    const badges = calculateBadges();
    const gt = badges.find((b) => b.id === 'globe-trotter');
    expect(gt.winner).toBe('alice@d.com');
    expect(gt.value).toBeGreaterThan(5000);
  });

  test('Homebody — awarded to user with highest % same location', () => {
    checkinRepo.findAllByEmailOrdered.mockReturnValue([
      checkin('bob@d.com', 'Delhi', 'IN', 28.66, 77.23, '2025-01-01T10:00'),
      checkin('bob@d.com', 'Delhi', 'IN', 28.66, 77.23, '2025-01-02T10:00'),
      checkin('bob@d.com', 'Delhi', 'IN', 28.66, 77.23, '2025-01-03T10:00'),
      checkin('bob@d.com', 'Nairobi', 'KE', -1.28, 36.82, '2025-01-04T10:00'),
      // Alice: 50/50
      checkin('alice@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-01T10:00'),
      checkin('alice@d.com', 'London', 'UK', 51.51, -0.13, '2025-01-02T10:00'),
    ]);
    const badges = calculateBadges();
    const hb = badges.find((b) => b.id === 'homebody');
    expect(hb.winner).toBe('bob@d.com');
    expect(hb.value).toBe(75); // 3/4 = 75%
  });

  test('Sprint Runner — awarded for largest single hop', () => {
    checkinRepo.findAllByEmailOrdered.mockReturnValue([
      // Carol: Cape Town → Tokyo (~14,700 km)
      checkin('carol@d.com', 'Cape Town', 'ZA', -33.93, 18.42, '2025-01-01T10:00'),
      checkin('carol@d.com', 'Tokyo', 'JP', 35.68, 139.65, '2025-01-02T10:00'),
      // Alice: shorter hop
      checkin('alice@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-01T10:00'),
      checkin('alice@d.com', 'London', 'UK', 51.51, -0.13, '2025-01-02T10:00'),
    ]);
    const badges = calculateBadges();
    const sr = badges.find((b) => b.id === 'sprint-runner');
    expect(sr.winner).toBe('carol@d.com');
    expect(sr.value).toBeGreaterThan(14000);
  });

  test('World Traveler — awarded for most unique countries', () => {
    checkinRepo.findAllByEmailOrdered.mockReturnValue([
      checkin('dave@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-01T10:00'),
      checkin('dave@d.com', 'London', 'UK', 51.51, -0.13, '2025-01-02T10:00'),
      checkin('dave@d.com', 'Paris', 'FR', 48.86, 2.35, '2025-01-03T10:00'),
      // Bob: 1 country
      checkin('bob@d.com', 'Delhi', 'IN', 28.66, 77.23, '2025-01-01T10:00'),
    ]);
    const badges = calculateBadges();
    const wt = badges.find((b) => b.id === 'world-traveler');
    expect(wt.winner).toBe('dave@d.com');
    expect(wt.value).toBe(3);
  });

  test('Frequent Flyer — awarded for most total checkins', () => {
    const manyCheckins = Array.from({ length: 10 }, (_, i) =>
      checkin('eve@d.com', 'Boston', 'US', 42.36, -71.06, `2025-01-${String(i + 1).padStart(2, '0')}T10:00`)
    );
    checkinRepo.findAllByEmailOrdered.mockReturnValue([
      ...manyCheckins,
      checkin('bob@d.com', 'Delhi', 'IN', 28.66, 77.23, '2025-01-01T10:00'),
    ]);
    const badges = calculateBadges();
    const ff = badges.find((b) => b.id === 'frequent-flyer');
    expect(ff.winner).toBe('eve@d.com');
    expect(ff.value).toBe(10);
  });

  test('Early Bird — awarded for most checkins before 9 AM', () => {
    checkinRepo.findAllByEmailOrdered.mockReturnValue([
      checkin('frank@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-01T06:00'),
      checkin('frank@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-02T07:30'),
      checkin('frank@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-03T08:59'),
      // One at 9 AM — does NOT count
      checkin('frank@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-04T09:00'),
      checkin('bob@d.com', 'Delhi', 'IN', 28.66, 77.23, '2025-01-01T10:00'),
    ]);
    const badges = calculateBadges();
    const eb = badges.find((b) => b.id === 'early-bird');
    expect(eb.winner).toBe('frank@d.com');
    expect(eb.value).toBe(3);
  });

  test('Night Owl — awarded for most checkins after 9 PM', () => {
    checkinRepo.findAllByEmailOrdered.mockReturnValue([
      checkin('frank@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-01T21:00'),
      checkin('frank@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-02T22:30'),
      checkin('frank@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-03T23:59'),
      // One at 8:59 PM — does NOT count (< 21)
      checkin('frank@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-04T20:59'),
      checkin('bob@d.com', 'Delhi', 'IN', 28.66, 77.23, '2025-01-01T10:00'),
    ]);
    const badges = calculateBadges();
    const no = badges.find((b) => b.id === 'night-owl');
    expect(no.winner).toBe('frank@d.com');
    expect(no.value).toBe(3);
  });

  test('badges with no qualifying user show null winner', () => {
    // All checkins at 12 PM — no early bird or night owl
    checkinRepo.findAllByEmailOrdered.mockReturnValue([
      checkin('a@d.com', 'Boston', 'US', 42.36, -71.06, '2025-01-01T12:00'),
    ]);
    const badges = calculateBadges();
    const eb = badges.find((b) => b.id === 'early-bird');
    const no = badges.find((b) => b.id === 'night-owl');
    expect(eb.winner).toBeNull();
    expect(no.winner).toBeNull();
  });
});
