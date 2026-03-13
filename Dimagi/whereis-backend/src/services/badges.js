const checkinRepo = require('../db/checkinRepository');
const { haversineKm } = require('../utils/geo');

/**
 * Group a sorted-by-email array of check-ins into a Map<email, checkins[]>.
 */
function groupByEmail(checkins) {
  const groups = new Map();
  for (const c of checkins) {
    if (!groups.has(c.email)) groups.set(c.email, []);
    groups.get(c.email).push(c);
  }
  return groups;
}

/**
 * 🌍 Globe Trotter — most total distance covered (sum of consecutive hops).
 */
function calcGlobeTrotter(groups) {
  let winner = null;
  let maxDist = 0;

  for (const [email, checkins] of groups) {
    let total = 0;
    for (let i = 1; i < checkins.length; i++) {
      total += haversineKm(
        checkins[i - 1].latitude, checkins[i - 1].longitude,
        checkins[i].latitude, checkins[i].longitude
      );
    }
    if (total > maxDist) {
      maxDist = total;
      winner = email;
    }
  }

  return {
    id: 'globe-trotter',
    icon: '🌍',
    name: 'Globe Trotter',
    description: 'Most total distance covered',
    winner,
    stat: winner ? `${Math.round(maxDist).toLocaleString()} km` : null,
    value: Math.round(maxDist),
  };
}

/**
 * 🏠 Biggest Homebody — highest % of check-ins from the same location.
 */
function calcHomebody(groups) {
  let winner = null;
  let maxPct = 0;
  let topLocation = '';

  for (const [email, checkins] of groups) {
    const counts = {};
    for (const c of checkins) {
      counts[c.location_name] = (counts[c.location_name] || 0) + 1;
    }
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    const pct = top[1] / checkins.length;
    if (pct > maxPct || (pct === maxPct && top[1] > 0)) {
      maxPct = pct;
      winner = email;
      topLocation = top[0];
    }
  }

  return {
    id: 'homebody',
    icon: '🏠',
    name: 'Biggest Homebody',
    description: 'Most check-ins from the same location',
    winner,
    stat: winner ? `${Math.round(maxPct * 100)}% at ${topLocation}` : null,
    value: Math.round(maxPct * 100),
  };
}

/**
 * 🏃 Sprint Runner — largest single-hop distance between consecutive check-ins.
 */
function calcSprintRunner(groups) {
  let winner = null;
  let maxHop = 0;
  let hopFrom = '';
  let hopTo = '';

  for (const [email, checkins] of groups) {
    for (let i = 1; i < checkins.length; i++) {
      const dist = haversineKm(
        checkins[i - 1].latitude, checkins[i - 1].longitude,
        checkins[i].latitude, checkins[i].longitude
      );
      if (dist > maxHop) {
        maxHop = dist;
        winner = email;
        hopFrom = checkins[i - 1].location_name;
        hopTo = checkins[i].location_name;
      }
    }
  }

  return {
    id: 'sprint-runner',
    icon: '🏃',
    name: 'Sprint Runner',
    description: 'Largest single jump between check-ins',
    winner,
    stat: winner ? `${Math.round(maxHop).toLocaleString()} km (${hopFrom} → ${hopTo})` : null,
    value: Math.round(maxHop),
  };
}

/**
 * 🗺️ World Traveler — most unique countries visited.
 */
function calcWorldTraveler(groups) {
  let winner = null;
  let maxCountries = 0;

  for (const [email, checkins] of groups) {
    const countries = new Set(checkins.map((c) => c.country));
    if (countries.size > maxCountries) {
      maxCountries = countries.size;
      winner = email;
    }
  }

  return {
    id: 'world-traveler',
    icon: '🗺️',
    name: 'World Traveler',
    description: 'Most unique countries visited',
    winner,
    stat: winner ? `${maxCountries} ${maxCountries === 1 ? 'country' : 'countries'}` : null,
    value: maxCountries,
  };
}

/**
 * ✈️ Frequent Flyer — most total check-ins.
 */
function calcFrequentFlyer(groups) {
  let winner = null;
  let maxCount = 0;

  for (const [email, checkins] of groups) {
    if (checkins.length > maxCount) {
      maxCount = checkins.length;
      winner = email;
    }
  }

  return {
    id: 'frequent-flyer',
    icon: '✈️',
    name: 'Frequent Flyer',
    description: 'Most total check-ins',
    winner,
    stat: winner ? `${maxCount} check-in${maxCount !== 1 ? 's' : ''}` : null,
    value: maxCount,
  };
}

/**
 * 🌅 Early Bird — most check-ins before 9 AM.
 */
function calcEarlyBird(groups) {
  let winner = null;
  let maxEarly = 0;

  for (const [email, checkins] of groups) {
    let count = 0;
    for (const c of checkins) {
      const hour = new Date(c.timestamp).getHours();
      if (hour < 9) count++;
    }
    if (count > maxEarly) {
      maxEarly = count;
      winner = email;
    }
  }

  return {
    id: 'early-bird',
    icon: '🌅',
    name: 'Early Bird',
    description: 'Most check-ins before 9 AM',
    winner,
    stat: winner ? `${maxEarly} early check-in${maxEarly !== 1 ? 's' : ''}` : null,
    value: maxEarly,
  };
}

/**
 * 🦉 Night Owl — most check-ins after 9 PM.
 */
function calcNightOwl(groups) {
  let winner = null;
  let maxLate = 0;

  for (const [email, checkins] of groups) {
    let count = 0;
    for (const c of checkins) {
      const hour = new Date(c.timestamp).getHours();
      if (hour >= 21) count++;
    }
    if (count > maxLate) {
      maxLate = count;
      winner = email;
    }
  }

  return {
    id: 'night-owl',
    icon: '🦉',
    name: 'Night Owl',
    description: 'Most check-ins after 9 PM',
    winner,
    stat: winner ? `${maxLate} late check-in${maxLate !== 1 ? 's' : ''}` : null,
    value: maxLate,
  };
}

/**
 * Calculate all badges from the check-in database.
 * @returns {Array<object>} Array of badge results
 */
function calculateBadges() {
  const checkins = checkinRepo.findAllByEmailOrdered();

  if (checkins.length === 0) {
    return [];
  }

  const groups = groupByEmail(checkins);

  return [
    calcGlobeTrotter(groups),
    calcHomebody(groups),
    calcSprintRunner(groups),
    calcWorldTraveler(groups),
    calcFrequentFlyer(groups),
    calcEarlyBird(groups),
    calcNightOwl(groups),
  ];
}

module.exports = { calculateBadges };
