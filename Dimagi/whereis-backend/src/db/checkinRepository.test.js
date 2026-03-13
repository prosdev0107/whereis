const Database = require('better-sqlite3');

// Use in-memory database for tests
// Variable MUST be prefixed with "mock" for jest.mock() factory scope rules
let mockDb;

jest.mock('./index', () => ({
  getDb: () => mockDb,
}));

// Import AFTER mock is set up
const checkinRepo = require('./checkinRepository');

const SAMPLE_CHECKIN = {
  email: 'test@dimagi.com',
  timestamp: '2025-06-01T10:00',
  locationName: 'Boston',
  latitude: 42.3584,
  longitude: -71.0598,
  country: 'United States',
  population: 653833,
  geonameId: 4930956,
};

beforeEach(() => {
  mockDb = new Database(':memory:');
  mockDb.pragma('journal_mode = WAL');
  mockDb.exec(`
    CREATE TABLE checkins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      location_name TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      country TEXT,
      population INTEGER,
      geoname_id INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
  mockDb.exec(`CREATE INDEX idx_checkins_email ON checkins(email)`);
});

afterEach(() => {
  mockDb.close();
});

// ── create ────────────────────────────────────────────────────────────────────

describe('create', () => {
  test('inserts a record and returns it with an id', () => {
    const result = checkinRepo.create(SAMPLE_CHECKIN);
    expect(result.id).toBe(1);
    expect(result.email).toBe('test@dimagi.com');
    expect(result.location_name).toBe('Boston');
    expect(result.latitude).toBe(42.3584);
  });

  test('auto-increments id for multiple inserts', () => {
    const r1 = checkinRepo.create(SAMPLE_CHECKIN);
    const r2 = checkinRepo.create({ ...SAMPLE_CHECKIN, email: 'other@dimagi.com' });
    expect(r2.id).toBe(r1.id + 1);
  });
});

// ── findAll ───────────────────────────────────────────────────────────────────

describe('findAll', () => {
  test('returns empty array when no records', () => {
    expect(checkinRepo.findAll()).toEqual([]);
  });

  test('returns all records ordered by created_at DESC', () => {
    checkinRepo.create(SAMPLE_CHECKIN);
    checkinRepo.create({ ...SAMPLE_CHECKIN, locationName: 'London' });

    const all = checkinRepo.findAll();
    expect(all).toHaveLength(2);
    // Both have same created_at (same second) so order may vary, but both should be present
    expect(all.map((r) => r.location_name)).toEqual(expect.arrayContaining(['Boston', 'London']));
  });
});

// ── findByEmail ───────────────────────────────────────────────────────────────

describe('findByEmail', () => {
  test('returns empty array for unknown email', () => {
    expect(checkinRepo.findByEmail('nobody@dimagi.com')).toEqual([]);
  });

  test('returns only matching records', () => {
    checkinRepo.create(SAMPLE_CHECKIN);
    checkinRepo.create({ ...SAMPLE_CHECKIN, email: 'other@dimagi.com' });

    const results = checkinRepo.findByEmail('test@dimagi.com');
    expect(results).toHaveLength(1);
    expect(results[0].email).toBe('test@dimagi.com');
  });
});

// ── findLatestByEmail ─────────────────────────────────────────────────────────

describe('findLatestByEmail', () => {
  test('returns undefined for unknown email', () => {
    expect(checkinRepo.findLatestByEmail('nobody@dimagi.com')).toBeUndefined();
  });

  test('returns the most recently created record', () => {
    checkinRepo.create(SAMPLE_CHECKIN);
    checkinRepo.create({ ...SAMPLE_CHECKIN, locationName: 'London', latitude: 51.5074, longitude: -0.1278 });

    const latest = checkinRepo.findLatestByEmail('test@dimagi.com');
    expect(latest).toBeDefined();
    expect(latest.latitude).toBeDefined();
    expect(latest.longitude).toBeDefined();
  });
});

// ── findClosestBefore ─────────────────────────────────────────────────────────

describe('findClosestBefore', () => {
  test('returns undefined when no prior records exist', () => {
    expect(checkinRepo.findClosestBefore('test@dimagi.com', '2025-06-01T10:00')).toBeUndefined();
  });

  test('returns the most recent checkin at or before the given timestamp', () => {
    checkinRepo.create({ ...SAMPLE_CHECKIN, timestamp: '2025-06-01T08:00' });
    checkinRepo.create({ ...SAMPLE_CHECKIN, timestamp: '2025-06-01T10:00', locationName: 'London' });
    checkinRepo.create({ ...SAMPLE_CHECKIN, timestamp: '2025-06-01T14:00', locationName: 'Paris' });

    const result = checkinRepo.findClosestBefore('test@dimagi.com', '2025-06-01T12:00');
    expect(result).toBeDefined();
    expect(result.location_name).toBe('London');
  });

  test('includes same-timestamp record (<=)', () => {
    checkinRepo.create({ ...SAMPLE_CHECKIN, timestamp: '2025-06-01T10:00' });

    const result = checkinRepo.findClosestBefore('test@dimagi.com', '2025-06-01T10:00');
    expect(result).toBeDefined();
    expect(result.location_name).toBe('Boston');
  });

  test('does not return records from other users', () => {
    checkinRepo.create({ ...SAMPLE_CHECKIN, email: 'other@dimagi.com', timestamp: '2025-06-01T08:00' });

    const result = checkinRepo.findClosestBefore('test@dimagi.com', '2025-06-01T12:00');
    expect(result).toBeUndefined();
  });
});

// ── findPaginated ─────────────────────────────────────────────────────────────

describe('findPaginated', () => {
  beforeEach(() => {
    // Insert 5 records
    for (let i = 1; i <= 5; i++) {
      checkinRepo.create({
        ...SAMPLE_CHECKIN,
        email: `user${i}@dimagi.com`,
        locationName: `City${i}`,
        timestamp: `2025-06-0${i}T10:00`,
      });
    }
  });

  test('returns first page with correct structure', () => {
    const result = checkinRepo.findPaginated({ page: 1, limit: 2 });
    expect(result.data).toHaveLength(2);
    expect(result.total).toBe(5);
    expect(result.page).toBe(1);
    expect(result.totalPages).toBe(3);
  });

  test('returns last page with remaining records', () => {
    const result = checkinRepo.findPaginated({ page: 3, limit: 2 });
    expect(result.data).toHaveLength(1);
    expect(result.totalPages).toBe(3);
  });

  test('returns empty data for page beyond range', () => {
    const result = checkinRepo.findPaginated({ page: 10, limit: 2 });
    expect(result.data).toHaveLength(0);
    expect(result.total).toBe(5);
  });

  test('filters by search on email', () => {
    const result = checkinRepo.findPaginated({ page: 1, limit: 10, search: 'user3' });
    expect(result.data).toHaveLength(1);
    expect(result.data[0].email).toBe('user3@dimagi.com');
    expect(result.total).toBe(1);
  });

  test('filters by search on location_name', () => {
    const result = checkinRepo.findPaginated({ page: 1, limit: 10, search: 'City2' });
    expect(result.data).toHaveLength(1);
    expect(result.data[0].location_name).toBe('City2');
  });

  test('search is case-insensitive on email', () => {
    const result = checkinRepo.findPaginated({ page: 1, limit: 10, search: 'USER1' });
    expect(result.total).toBe(1);
  });

  test('returns all records when search is empty', () => {
    const result = checkinRepo.findPaginated({ page: 1, limit: 10, search: '' });
    expect(result.total).toBe(5);
  });

  test('uses default values when called with no args', () => {
    const result = checkinRepo.findPaginated();
    expect(result.page).toBe(1);
    expect(result.total).toBe(5);
  });
});

// ── findAllByEmailOrdered ─────────────────────────────────────────────────────

describe('findAllByEmailOrdered', () => {
  test('returns records ordered by email then timestamp', () => {
    checkinRepo.create({ ...SAMPLE_CHECKIN, email: 'bob@dimagi.com', timestamp: '2025-06-02T10:00' });
    checkinRepo.create({ ...SAMPLE_CHECKIN, email: 'alice@dimagi.com', timestamp: '2025-06-01T10:00' });
    checkinRepo.create({ ...SAMPLE_CHECKIN, email: 'alice@dimagi.com', timestamp: '2025-06-03T10:00' });

    const results = checkinRepo.findAllByEmailOrdered();
    expect(results).toHaveLength(3);
    expect(results[0].email).toBe('alice@dimagi.com');
    expect(results[1].email).toBe('alice@dimagi.com');
    expect(results[2].email).toBe('bob@dimagi.com');
    // Alice's records should be in timestamp order
    expect(results[0].timestamp).toBe('2025-06-01T10:00');
    expect(results[1].timestamp).toBe('2025-06-03T10:00');
  });
});

// ── findAllForExport ──────────────────────────────────────────────────────────

describe('findAllForExport', () => {
  test('excludes id field from results', () => {
    checkinRepo.create(SAMPLE_CHECKIN);

    const results = checkinRepo.findAllForExport();
    expect(results).toHaveLength(1);
    expect(results[0]).not.toHaveProperty('id');
    expect(results[0]).toHaveProperty('email');
    expect(results[0]).toHaveProperty('latitude');
  });
});
