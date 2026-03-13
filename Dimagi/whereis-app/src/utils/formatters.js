/**
 * Format a date string into a human-readable locale string.
 * Returns a dash for null/undefined values.
 */
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

/**
 * Format a population number into a compact human-readable string.
 * e.g. 1500000 → "1.5M", 45000 → "45K"
 */
export function formatPopulation(pop) {
  if (!pop || pop === 0) return '';
  if (pop >= 1_000_000) return `${(pop / 1_000_000).toFixed(1)}M`;
  if (pop >= 1_000) return `${(pop / 1_000).toFixed(0)}K`;
  return String(pop);
}

/**
 * Format a distance in km into a compact human-readable string.
 * e.g. 0.5 → "<1 km", 1234 → "1.2K km"
 */
export function formatDistance(km) {
  if (km == null) return '';
  if (km < 1) return '<1 km';
  if (km >= 1000) return `${(km / 1000).toFixed(1)}K km`;
  return `${km} km`;
}
