/**
 * Escape a value for safe CSV output.
 * Wraps in double quotes and escapes any internal double quotes.
 */
function csvEscape(value) {
  if (value == null) return '""';
  const str = String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

module.exports = { csvEscape };
