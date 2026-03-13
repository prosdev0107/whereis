const { csvEscape } = require('./csv');

describe('csvEscape', () => {
  test('wraps plain string in double quotes', () => {
    expect(csvEscape('hello')).toBe('"hello"');
  });

  test('escapes internal double quotes', () => {
    expect(csvEscape('He said "hello"')).toBe('"He said ""hello"""');
  });

  test('handles null by returning empty quoted string', () => {
    expect(csvEscape(null)).toBe('""');
  });

  test('handles undefined by returning empty quoted string', () => {
    expect(csvEscape(undefined)).toBe('""');
  });

  test('converts numbers to quoted strings', () => {
    expect(csvEscape(42)).toBe('"42"');
  });

  test('handles strings with commas', () => {
    expect(csvEscape('Boston, MA')).toBe('"Boston, MA"');
  });

  test('handles strings with newlines', () => {
    expect(csvEscape('line1\nline2')).toBe('"line1\nline2"');
  });

  test('handles empty string', () => {
    expect(csvEscape('')).toBe('""');
  });
});
