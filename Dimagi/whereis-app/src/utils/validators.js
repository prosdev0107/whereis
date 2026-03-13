const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LOCATION_LENGTH = 200;

/**
 * Validate all check-in form fields.
 * Returns an object with field names as keys and error messages as values.
 * Empty object means all fields are valid.
 */
export function validateCheckinFields({ email, timestamp, location }) {
  const errors = {};

  // Email
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    errors.email = 'Email is required';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email (e.g. nick@dimagi.com)';
  }

  // Timestamp
  if (!timestamp) {
    errors.timestamp = 'Date & time is required';
  } else {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) {
      errors.timestamp = 'Invalid date format';
    } else if (date > new Date()) {
      errors.timestamp = 'Date cannot be in the future';
    }
  }

  // Location
  const trimmedLocation = location.trim();
  if (!trimmedLocation) {
    errors.location = 'Location is required';
  } else if (trimmedLocation.length < 2) {
    errors.location = 'Location must be at least 2 characters';
  } else if (trimmedLocation.length > MAX_LOCATION_LENGTH) {
    errors.location = `Location must be under ${MAX_LOCATION_LENGTH} characters`;
  }

  return errors;
}

export { MAX_LOCATION_LENGTH };
