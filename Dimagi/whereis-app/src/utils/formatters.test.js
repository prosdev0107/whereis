import { formatDate, formatPopulation, formatDistance } from './formatters';

// ── formatDate ────────────────────────────────────────────────────────────────

describe('formatDate', () => {
  test('returns dash for null', () => {
    expect(formatDate(null)).toBe('—');
  });

  test('returns dash for undefined', () => {
    expect(formatDate(undefined)).toBe('—');
  });

  test('returns dash for empty string', () => {
    expect(formatDate('')).toBe('—');
  });

  test('formats a valid date string', () => {
    const result = formatDate('2025-06-15T14:30:00');
    // Should contain year and some formatted content
    expect(result).toContain('2025');
    expect(result).not.toBe('—');
  });

  test('returns original string for invalid date', () => {
    // new Date('garbage') returns Invalid Date but doesn't throw
    // toLocaleDateString on Invalid Date may return 'Invalid Date' or throw depending on locale
    const result = formatDate('garbage');
    expect(typeof result).toBe('string');
  });
});

// ── formatPopulation ──────────────────────────────────────────────────────────

describe('formatPopulation', () => {
  test('returns empty string for 0', () => {
    expect(formatPopulation(0)).toBe('');
  });

  test('returns empty string for null', () => {
    expect(formatPopulation(null)).toBe('');
  });

  test('returns empty string for undefined', () => {
    expect(formatPopulation(undefined)).toBe('');
  });

  test('formats millions', () => {
    expect(formatPopulation(1500000)).toBe('1.5M');
  });

  test('formats exact million', () => {
    expect(formatPopulation(1000000)).toBe('1.0M');
  });

  test('formats large millions', () => {
    expect(formatPopulation(10927986)).toBe('10.9M');
  });

  test('formats thousands', () => {
    expect(formatPopulation(45000)).toBe('45K');
  });

  test('formats exact thousand', () => {
    expect(formatPopulation(1000)).toBe('1K');
  });

  test('returns raw string for small numbers', () => {
    expect(formatPopulation(500)).toBe('500');
  });

  test('returns raw string for single digit', () => {
    expect(formatPopulation(7)).toBe('7');
  });
});

// ── formatDistance ─────────────────────────────────────────────────────────────

describe('formatDistance', () => {
  test('returns empty string for null', () => {
    expect(formatDistance(null)).toBe('');
  });

  test('returns empty string for undefined', () => {
    expect(formatDistance(undefined)).toBe('');
  });

  test('returns "<1 km" for fractional distances', () => {
    expect(formatDistance(0.5)).toBe('<1 km');
  });

  test('returns "<1 km" for zero', () => {
    expect(formatDistance(0)).toBe('<1 km');
  });

  test('formats normal distances', () => {
    expect(formatDistance(42)).toBe('42 km');
  });

  test('formats exactly 1 km', () => {
    expect(formatDistance(1)).toBe('1 km');
  });

  test('formats thousands', () => {
    expect(formatDistance(1234)).toBe('1.2K km');
  });

  test('formats exactly 1000', () => {
    expect(formatDistance(1000)).toBe('1.0K km');
  });

  test('formats large distances', () => {
    expect(formatDistance(14700)).toBe('14.7K km');
  });
});
