function normalizeEnum(value, allowedValues) {
  const normalized = String(value ?? '').trim().toUpperCase();
  return allowedValues.includes(normalized) ? normalized : null;
}

function isValidDateOnly(value) {
  if (typeof value !== 'string') return false;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

module.exports = { normalizeEnum, isValidDateOnly };
