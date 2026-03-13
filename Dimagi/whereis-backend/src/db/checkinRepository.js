const { getDb } = require('./index');

const SELECT_FIELDS = `
  id, email, timestamp, location_name, latitude, longitude, country, population, created_at
`;

class CheckinRepository {
  /**
   * Insert a new check-in record.
   * @param {object} data
   * @param {string} data.email
   * @param {string} data.timestamp
   * @param {string} data.locationName - Resolved place name
   * @param {number} data.latitude
   * @param {number} data.longitude
   * @param {string} data.country
   * @param {number} data.population
   * @param {number} data.geonameId
   * @returns {object} The inserted record with its id
   */
  create(data) {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO checkins (email, timestamp, location_name, latitude, longitude, country, population, geoname_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.email,
      data.timestamp,
      data.locationName,
      data.latitude,
      data.longitude,
      data.country,
      data.population,
      data.geonameId
    );

    return {
      id: result.lastInsertRowid,
      email: data.email,
      timestamp: data.timestamp,
      location_name: data.locationName,
      latitude: data.latitude,
      longitude: data.longitude,
      country: data.country,
      population: data.population,
    };
  }

  /**
   * Get all check-in records, most recent first.
   * @returns {Array<object>}
   */
  findAll() {
    const db = getDb();
    return db.prepare(`
      SELECT ${SELECT_FIELDS} FROM checkins ORDER BY created_at DESC
    `).all();
  }

  /**
   * Get paginated check-in records with optional search.
   * @param {object} options
   * @param {number} options.page - 1-based page number
   * @param {number} options.limit - Records per page
   * @param {string} options.search - Search term (matches email or location_name)
   * @returns {{ data: Array<object>, total: number, page: number, totalPages: number }}
   */
  findPaginated({ page = 1, limit = 15, search = '' } = {}) {
    const db = getDb();
    const offset = (page - 1) * limit;

    let whereClause = '';
    const params = [];

    if (search) {
      whereClause = `WHERE email LIKE ? OR location_name LIKE ? OR country LIKE ?`;
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    const countRow = db.prepare(`
      SELECT COUNT(*) as total FROM checkins ${whereClause}
    `).get(...params);

    const data = db.prepare(`
      SELECT ${SELECT_FIELDS} FROM checkins ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    return {
      data,
      total: countRow.total,
      page,
      totalPages: Math.ceil(countRow.total / limit),
    };
  }

  /**
   * Get check-in history for a specific person by email.
   * @param {string} email
   * @returns {Array<object>}
   */
  findByEmail(email) {
    const db = getDb();
    return db.prepare(`
      SELECT ${SELECT_FIELDS} FROM checkins WHERE email = ? ORDER BY timestamp DESC
    `).all(email);
  }

  /**
   * Get the most recent check-in for a given email.
   * Useful for distance-based sorting (last known location).
   * @param {string} email
   * @returns {object|undefined} Most recent check-in or undefined
   */
  findLatestByEmail(email) {
    const db = getDb();
    return db.prepare(`
      SELECT latitude, longitude, location_name, country
      FROM checkins
      WHERE email = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(email);
  }

  /**
   * Find the user's most recent check-in chronologically before a given timestamp.
   * Used for travel-speed validation (you can't fly Delhi→Seattle in 15 min).
   * @param {string} email
   * @param {string} timestamp - ISO or datetime-local string
   * @returns {object|undefined} { latitude, longitude, timestamp, location_name }
   */
  findClosestBefore(email, timestamp) {
    const db = getDb();
    return db.prepare(`
      SELECT latitude, longitude, timestamp, location_name
      FROM checkins
      WHERE email = ? AND timestamp <= ?
      ORDER BY timestamp DESC
      LIMIT 1
    `).get(email, timestamp);
  }

  /**
   * Get all check-ins ordered by email then timestamp.
   * Used by the badges service to process per-user sequences.
   * @returns {Array<object>}
   */
  findAllByEmailOrdered() {
    const db = getDb();
    return db.prepare(`
      SELECT ${SELECT_FIELDS} FROM checkins ORDER BY email ASC, timestamp ASC
    `).all();
  }

  /**
   * Get all records for CSV export (excludes id).
   * @returns {Array<object>}
   */
  findAllForExport() {
    const db = getDb();
    return db.prepare(`
      SELECT email, timestamp, location_name, latitude, longitude, country, population, created_at
      FROM checkins
      ORDER BY created_at DESC
    `).all();
  }
}

module.exports = new CheckinRepository();
