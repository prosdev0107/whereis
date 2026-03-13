const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LOCATION_LENGTH = 200;

function validateEmail(email) {
  if (typeof email !== 'string') return 'Email must be a string';
  const trimmed = email.trim();
  if (!trimmed) return 'Email is required';
  if (!EMAIL_REGEX.test(trimmed)) return 'Invalid email format';
  return null;
}

function validateTimestamp(timestamp) {
  if (typeof timestamp !== 'string') return 'Timestamp must be a string';
  const trimmed = timestamp.trim();
  if (!trimmed) return 'Timestamp is required';

  const date = new Date(trimmed);
  if (isNaN(date.getTime())) return 'Invalid date format. Use YYYY-MM-DD HH:mm or ISO 8601';

  // Don't allow future dates
  if (date > new Date()) return 'Timestamp cannot be in the future';

  return null;
}

function validateLocation(location) {
  if (typeof location !== 'string') return 'Location must be a string';
  const trimmed = location.trim();
  if (!trimmed) return 'Location is required';
  if (trimmed.length > MAX_LOCATION_LENGTH) return `Location must be under ${MAX_LOCATION_LENGTH} characters`;
  if (trimmed.length < 2) return 'Location must be at least 2 characters';
  return null;
}

/**
 * Check if a string is a valid email format.
 */
function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email);
}

/**
 * Sanitize a string: trim whitespace and strip HTML tags.
 */
function sanitize(str) {
  return str.trim().replace(/<[^>]*>/g, '');
}

module.exports = {
  validateEmail,
  validateTimestamp,
  validateLocation,
  isValidEmail,
  sanitize,
};
