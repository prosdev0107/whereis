const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'whereis.db');

let db;

function getDb() {
  if (!db) {
    // Ensure the data directory exists
    const fs = require('fs');
    const dataDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initTables();
  }
  return db;
}

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS checkins (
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

  // Index for fast lookups by email
  db.exec(`CREATE INDEX IF NOT EXISTS idx_checkins_email ON checkins(email)`);
}

module.exports = { getDb };
