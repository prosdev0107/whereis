import { validateCheckinFields, MAX_LOCATION_LENGTH } from './validators';

describe('validateCheckinFields', () => {
  const validFields = {
    email: 'nick@dimagi.com',
    timestamp: '2025-01-01T10:00',
    location: 'Boston',
  };

  test('returns empty object for valid input', () => {
    expect(validateCheckinFields(validFields)).toEqual({});
  });

  // ── Email validation ──────────────────────────────────────────────────────

  test('requires email', () => {
    const errors = validateCheckinFields({ ...validFields, email: '' });
    expect(errors.email).toBe('Email is required');
  });

  test('requires email (whitespace-only)', () => {
    const errors = validateCheckinFields({ ...validFields, email: '   ' });
    expect(errors.email).toBe('Email is required');
  });

  test('rejects invalid email format', () => {
    const errors = validateCheckinFields({ ...validFields, email: 'not-an-email' });
    expect(errors.email).toContain('valid email');
  });

  test('rejects email without domain', () => {
    const errors = validateCheckinFields({ ...validFields, email: 'nick@' });
    expect(errors.email).toBeDefined();
  });

  test('accepts valid email with subdomain', () => {
    const errors = validateCheckinFields({ ...validFields, email: 'nick@sub.dimagi.com' });
    expect(errors.email).toBeUndefined();
  });

  // ── Timestamp validation ──────────────────────────────────────────────────

  test('requires timestamp', () => {
    const errors = validateCheckinFields({ ...validFields, timestamp: '' });
    expect(errors.timestamp).toBe('Date & time is required');
  });

  test('rejects invalid date format', () => {
    const errors = validateCheckinFields({ ...validFields, timestamp: 'garbage' });
    expect(errors.timestamp).toBe('Invalid date format');
  });

  test('rejects future timestamp', () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    const errors = validateCheckinFields({ ...validFields, timestamp: future });
    expect(errors.timestamp).toBe('Date cannot be in the future');
  });

  test('accepts past timestamp', () => {
    const errors = validateCheckinFields({ ...validFields, timestamp: '2020-06-15T14:30' });
    expect(errors.timestamp).toBeUndefined();
  });

  // ── Location validation ───────────────────────────────────────────────────

  test('requires location', () => {
    const errors = validateCheckinFields({ ...validFields, location: '' });
    expect(errors.location).toBe('Location is required');
  });

  test('requires location (whitespace-only)', () => {
    const errors = validateCheckinFields({ ...validFields, location: '  ' });
    expect(errors.location).toBe('Location is required');
  });

  test('rejects single-character location', () => {
    const errors = validateCheckinFields({ ...validFields, location: 'X' });
    expect(errors.location).toContain('at least 2 characters');
  });

  test('rejects location over max length', () => {
    const errors = validateCheckinFields({ ...validFields, location: 'A'.repeat(MAX_LOCATION_LENGTH + 1) });
    expect(errors.location).toContain(`under ${MAX_LOCATION_LENGTH}`);
  });

  test('accepts two-character location', () => {
    const errors = validateCheckinFields({ ...validFields, location: 'NY' });
    expect(errors.location).toBeUndefined();
  });

  test('accepts location at max length boundary', () => {
    const errors = validateCheckinFields({ ...validFields, location: 'A'.repeat(MAX_LOCATION_LENGTH) });
    expect(errors.location).toBeUndefined();
  });

  // ── Multiple errors ───────────────────────────────────────────────────────

  test('returns all errors when all fields are invalid', () => {
    const errors = validateCheckinFields({ email: '', timestamp: '', location: '' });
    expect(Object.keys(errors)).toHaveLength(3);
    expect(errors.email).toBeDefined();
    expect(errors.timestamp).toBeDefined();
    expect(errors.location).toBeDefined();
  });
});

describe('MAX_LOCATION_LENGTH', () => {
  test('is exported and equals 200', () => {
    expect(MAX_LOCATION_LENGTH).toBe(200);
  });
});
