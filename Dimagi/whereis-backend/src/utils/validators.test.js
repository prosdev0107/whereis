const {
  validateEmail,
  validateTimestamp,
  validateLocation,
  isValidEmail,
  sanitize,
} = require('./validators');

// ── validateEmail ──────────────────────────────────────────────────────────────

describe('validateEmail', () => {
  test('returns null for valid email', () => {
    expect(validateEmail('nick@dimagi.com')).toBeNull();
  });

  test('accepts emails with dots and subdomains', () => {
    expect(validateEmail('first.last@sub.dimagi.com')).toBeNull();
  });

  test('accepts emails with plus addressing', () => {
    expect(validateEmail('nick+tag@dimagi.com')).toBeNull();
  });

  test('rejects non-string input (number)', () => {
    expect(validateEmail(123)).toBe('Email must be a string');
  });

  test('rejects non-string input (null)', () => {
    expect(validateEmail(null)).toBe('Email must be a string');
  });

  test('rejects non-string input (undefined)', () => {
    expect(validateEmail(undefined)).toBe('Email must be a string');
  });

  test('rejects empty string', () => {
    expect(validateEmail('')).toBe('Email is required');
  });

  test('rejects whitespace-only string', () => {
    expect(validateEmail('   ')).toBe('Email is required');
  });

  test('rejects missing @', () => {
    expect(validateEmail('nickdimagi.com')).toBe('Invalid email format');
  });

  test('rejects missing domain', () => {
    expect(validateEmail('nick@')).toBe('Invalid email format');
  });

  test('rejects missing local part', () => {
    expect(validateEmail('@dimagi.com')).toBe('Invalid email format');
  });

  test('rejects double @', () => {
    expect(validateEmail('nick@@dimagi.com')).toBe('Invalid email format');
  });

  test('rejects spaces in email', () => {
    expect(validateEmail('nick @dimagi.com')).toBe('Invalid email format');
  });

  test('trims whitespace before validating', () => {
    expect(validateEmail('  nick@dimagi.com  ')).toBeNull();
  });
});

// ── validateTimestamp ──────────────────────────────────────────────────────────

describe('validateTimestamp', () => {
  test('returns null for valid past datetime-local', () => {
    expect(validateTimestamp('2025-01-01T10:00')).toBeNull();
  });

  test('returns null for valid ISO 8601', () => {
    expect(validateTimestamp('2025-06-15T14:30:00Z')).toBeNull();
  });

  test('returns null for date-only string (treated as midnight)', () => {
    expect(validateTimestamp('2020-01-01')).toBeNull();
  });

  test('rejects non-string input', () => {
    expect(validateTimestamp(12345)).toBe('Timestamp must be a string');
  });

  test('rejects null', () => {
    expect(validateTimestamp(null)).toBe('Timestamp must be a string');
  });

  test('rejects empty string', () => {
    expect(validateTimestamp('')).toBe('Timestamp is required');
  });

  test('rejects whitespace-only', () => {
    expect(validateTimestamp('   ')).toBe('Timestamp is required');
  });

  test('rejects garbage string', () => {
    expect(validateTimestamp('not-a-date')).toBe('Invalid date format. Use YYYY-MM-DD HH:mm or ISO 8601');
  });

  test('rejects future timestamp', () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    expect(validateTimestamp(future)).toBe('Timestamp cannot be in the future');
  });

  test('rejects far-future date', () => {
    expect(validateTimestamp('2099-12-31T23:59')).toBe('Timestamp cannot be in the future');
  });
});

// ── validateLocation ──────────────────────────────────────────────────────────

describe('validateLocation', () => {
  test('returns null for valid location', () => {
    expect(validateLocation('Boston')).toBeNull();
  });

  test('returns null for location with accents', () => {
    expect(validateLocation('São Paulo')).toBeNull();
  });

  test('returns null for two-character location', () => {
    expect(validateLocation('NY')).toBeNull();
  });

  test('rejects non-string input', () => {
    expect(validateLocation(42)).toBe('Location must be a string');
  });

  test('rejects null', () => {
    expect(validateLocation(null)).toBe('Location must be a string');
  });

  test('rejects empty string', () => {
    expect(validateLocation('')).toBe('Location is required');
  });

  test('rejects whitespace-only', () => {
    expect(validateLocation('   ')).toBe('Location is required');
  });

  test('rejects single character', () => {
    expect(validateLocation('X')).toBe('Location must be at least 2 characters');
  });

  test('rejects location over 200 characters', () => {
    const long = 'A'.repeat(201);
    expect(validateLocation(long)).toBe('Location must be under 200 characters');
  });

  test('accepts location exactly at 200 characters', () => {
    expect(validateLocation('A'.repeat(200))).toBeNull();
  });
});

// ── isValidEmail ──────────────────────────────────────────────────────────────

describe('isValidEmail', () => {
  test('returns true for valid email', () => {
    expect(isValidEmail('nick@dimagi.com')).toBe(true);
  });

  test('returns false for invalid email', () => {
    expect(isValidEmail('not-an-email')).toBe(false);
  });

  test('returns false for non-string', () => {
    expect(isValidEmail(123)).toBe(false);
    expect(isValidEmail(null)).toBe(false);
  });
});

// ── sanitize ──────────────────────────────────────────────────────────────────

describe('sanitize', () => {
  test('trims whitespace', () => {
    expect(sanitize('  hello  ')).toBe('hello');
  });

  test('strips HTML tags', () => {
    expect(sanitize('<script>alert("xss")</script>')).toBe('alert("xss")');
  });

  test('strips mixed HTML tags', () => {
    expect(sanitize('Hello <b>World</b>!')).toBe('Hello World!');
  });

  test('strips nested tags', () => {
    expect(sanitize('<div><p>text</p></div>')).toBe('text');
  });

  test('preserves plain text', () => {
    expect(sanitize('Boston, MA')).toBe('Boston, MA');
  });

  test('strips self-closing tags', () => {
    expect(sanitize('line<br/>break')).toBe('linebreak');
  });
});
