#!/usr/bin/env node
/**
 * seed.js — Populate the Whereis database with realistic test data.
 *
 * Usage:
 *   node scripts/seed.js           # append seed data
 *   node scripts/seed.js --clean   # wipe table first, then seed
 */

const { getDb } = require('../src/db');
const { haversineKm } = require('../src/utils/geo');

// ---------------------------------------------------------------------------
// City dataset (pre-resolved — no GeoNames API calls)
// ---------------------------------------------------------------------------
const CITIES = {
  boston:        { name: 'Boston',          lat: 42.3584,  lng: -71.0598, country: 'United States',  pop: 653833,  gid: 4930956 },
  delhi:        { name: 'Delhi',           lat: 28.6600,  lng: 77.2300,  country: 'India',          pop: 10927986, gid: 1273294 },
  nairobi:      { name: 'Nairobi',         lat: -1.2833,  lng: 36.8167,  country: 'Kenya',          pop: 4397073, gid: 184745 },
  darEsSalaam:  { name: 'Dar es Salaam',   lat: -6.8000,  lng: 39.2833,  country: 'Tanzania',       pop: 4364541, gid: 160263 },
  kampala:      { name: 'Kampala',         lat: 0.3163,   lng: 32.5822,  country: 'Uganda',         pop: 1680600, gid: 232422 },
  capeTown:     { name: 'Cape Town',       lat: -33.9258, lng: 18.4232,  country: 'South Africa',   pop: 3433441, gid: 3369157 },
  london:       { name: 'London',          lat: 51.5074,  lng: -0.1278,  country: 'United Kingdom', pop: 7556900, gid: 2643743 },
  paris:        { name: 'Paris',           lat: 48.8566,  lng: 2.3522,   country: 'France',         pop: 2138551, gid: 2988507 },
  tokyo:        { name: 'Tokyo',           lat: 35.6762,  lng: 139.6503, country: 'Japan',          pop: 8336599, gid: 1850147 },
  sydney:       { name: 'Sydney',          lat: -33.8688, lng: 151.2093, country: 'Australia',      pop: 4627345, gid: 2147714 },
  saoPaulo:     { name: 'São Paulo',       lat: -23.5505, lng: -46.6333, country: 'Brazil',         pop: 10021295, gid: 3448439 },
  lagos:        { name: 'Lagos',           lat: 6.4541,   lng: 3.3947,   country: 'Nigeria',        pop: 9000000, gid: 2332459 },
  newYork:      { name: 'New York',        lat: 40.7128,  lng: -74.0060, country: 'United States',  pop: 8175133, gid: 5128581 },
  maputo:       { name: 'Maputo',          lat: -25.9653, lng: 32.5892,  country: 'Mozambique',     pop: 1191613, gid: 1040652 },
  amsterdam:    { name: 'Amsterdam',       lat: 52.3676,  lng: 4.9041,   country: 'Netherlands',    pop: 741636,  gid: 2759794 },
};

// ---------------------------------------------------------------------------
// Timestamp helper — advances a Date by the minimum realistic travel time
// between two cities plus a comfortable buffer.
// ---------------------------------------------------------------------------
function advanceTime(date, fromCity, toCity, extraHours = 2) {
  const dist = haversineKm(fromCity.lat, fromCity.lng, toCity.lat, toCity.lng);
  // Travel at 900 km/h + buffer to stay well under the 1200 km/h validator
  const travelHours = dist / 900;
  const totalHours = travelHours + extraHours;
  return new Date(date.getTime() + totalHours * 3600_000);
}

function fmt(date) {
  // Format as "YYYY-MM-DD HH:mm" (compatible with the DB and validator)
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fmtWithHour(date, hour) {
  const d = new Date(date);
  d.setHours(hour, Math.floor(Math.random() * 50) + 5, 0, 0); // 05-55 min
  return fmt(d);
}

// ---------------------------------------------------------------------------
// User itineraries — each designed to win (or compete for) a specific badge
// ---------------------------------------------------------------------------
function buildItineraries() {
  const C = CITIES;
  const itineraries = [];

  // 1. alice@dimagi.com — 🌍 Globe Trotter (most total distance)
  //    Hops across many far-flung cities
  {
    const cities = [C.boston, C.london, C.nairobi, C.delhi, C.tokyo, C.sydney, C.saoPaulo, C.lagos, C.capeTown, C.amsterdam, C.newYork];
    let t = new Date('2025-06-01T09:00:00');
    const records = [];
    for (let i = 0; i < cities.length; i++) {
      if (i > 0) t = advanceTime(t, cities[i - 1], cities[i]);
      records.push({ email: 'alice@dimagi.com', timestamp: fmt(t), city: cities[i] });
    }
    itineraries.push(...records);
  }

  // 2. bob@dimagi.com — 🏠 Biggest Homebody (most % from same location)
  //    8 check-ins, 7 from Delhi
  {
    let t = new Date('2025-07-01T10:00:00');
    const records = [];
    for (let i = 0; i < 7; i++) {
      records.push({ email: 'bob@dimagi.com', timestamp: fmt(t), city: C.delhi });
      t = new Date(t.getTime() + 24 * 3600_000); // next day
    }
    // One trip to nearby city
    t = advanceTime(t, C.delhi, C.nairobi);
    records.push({ email: 'bob@dimagi.com', timestamp: fmt(t), city: C.nairobi });
    itineraries.push(...records);
  }

  // 3. carol@dimagi.com — 🏃 Sprint Runner (largest single hop)
  //    Cape Town → Tokyo is ~14,700 km (one of the longest city pairs)
  {
    let t = new Date('2025-08-10T08:00:00');
    const records = [];
    records.push({ email: 'carol@dimagi.com', timestamp: fmt(t), city: C.capeTown });
    t = advanceTime(t, C.capeTown, C.tokyo); // ~14,700 km
    records.push({ email: 'carol@dimagi.com', timestamp: fmt(t), city: C.tokyo });
    // A couple of short hops so she has enough data
    t = advanceTime(t, C.tokyo, C.sydney);
    records.push({ email: 'carol@dimagi.com', timestamp: fmt(t), city: C.sydney });
    itineraries.push(...records);
  }

  // 4. dave@dimagi.com — 🗺️ World Traveler (most unique countries)
  //    1 check-in per country, spread across 8+ countries
  {
    const cities = [C.boston, C.london, C.paris, C.nairobi, C.delhi, C.tokyo, C.sydney, C.saoPaulo, C.lagos, C.maputo];
    let t = new Date('2025-04-01T11:00:00');
    const records = [];
    for (let i = 0; i < cities.length; i++) {
      if (i > 0) t = advanceTime(t, cities[i - 1], cities[i]);
      records.push({ email: 'dave@dimagi.com', timestamp: fmt(t), city: cities[i] });
    }
    itineraries.push(...records);
  }

  // 5. eve@dimagi.com — ✈️ Frequent Flyer (most check-ins)
  //    20 check-ins bouncing between nearby African cities
  {
    const loop = [C.nairobi, C.kampala, C.darEsSalaam, C.maputo, C.capeTown, C.lagos];
    let t = new Date('2025-05-01T09:00:00');
    const records = [];
    for (let i = 0; i < 20; i++) {
      const prev = i > 0 ? loop[(i - 1) % loop.length] : null;
      const city = loop[i % loop.length];
      if (prev) t = advanceTime(t, prev, city);
      records.push({ email: 'eve@dimagi.com', timestamp: fmt(t), city });
    }
    itineraries.push(...records);
  }

  // 6. frank@dimagi.com — 🌅 Early Bird + 🦉 Night Owl
  //    Half before 9 AM, half after 9 PM — stays in Boston area
  {
    let t = new Date('2025-09-01T06:00:00');
    const records = [];
    for (let i = 0; i < 12; i++) {
      const hour = i % 2 === 0 ? 6 : 22; // alternating 6 AM and 10 PM
      records.push({ email: 'frank@dimagi.com', timestamp: fmtWithHour(t, hour), city: C.boston });
      t = new Date(t.getTime() + 24 * 3600_000); // next day
    }
    itineraries.push(...records);
  }

  return itineraries;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function main() {
  const clean = process.argv.includes('--clean');
  const db = getDb();

  if (clean) {
    db.exec('DELETE FROM checkins');
    console.log('🗑️  Cleared all existing check-ins.');
  }

  const itineraries = buildItineraries();

  const stmt = db.prepare(`
    INSERT INTO checkins (email, timestamp, location_name, latitude, longitude, country, population, geoname_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertAll = db.transaction((rows) => {
    for (const r of rows) {
      stmt.run(
        r.email,
        r.timestamp,
        r.city.name,
        r.city.lat,
        r.city.lng,
        r.city.country,
        r.city.pop,
        r.city.gid
      );
    }
  });

  insertAll(itineraries);

  // --- Summary ---
  const users = [...new Set(itineraries.map((r) => r.email))];
  const total = db.prepare('SELECT COUNT(*) as cnt FROM checkins').get().cnt;

  console.log(`\n✅ Seeded ${itineraries.length} records for ${users.length} users.`);
  console.log(`   Total records in DB: ${total}\n`);

  console.log('👤 Users and their check-in counts:');
  for (const email of users) {
    const count = itineraries.filter((r) => r.email === email).length;
    const cities = [...new Set(itineraries.filter((r) => r.email === email).map((r) => r.city.name))];
    console.log(`   ${email.padEnd(25)} ${String(count).padStart(3)} check-ins  →  ${cities.join(', ')}`);
  }

  console.log('\n🏆 Expected badge winners:');
  console.log('   🌍 Globe Trotter    →  alice@dimagi.com  (most total distance)');
  console.log('   🏠 Homebody         →  bob@dimagi.com    (87% at Delhi)');
  console.log('   🏃 Sprint Runner    →  carol@dimagi.com  (Cape Town → Tokyo ~14,700 km)');
  console.log('   🗺️ World Traveler   →  dave@dimagi.com   (10 countries)');
  console.log('   ✈️ Frequent Flyer   →  eve@dimagi.com    (20 check-ins)');
  console.log('   🌅 Early Bird       →  frank@dimagi.com  (6 before 9 AM)');
  console.log('   🦉 Night Owl        →  frank@dimagi.com  (6 after 9 PM)');
  console.log('');
}

main();
