// Time helpers. All stored dates are UTC; these only compute "the user's day".
const safeZone = (tz) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch (e) {
    return 'UTC';
  }
};
exports.isValidTimezone = (tz) => typeof tz === 'string' && safeZone(tz) === tz;

function parts(date, tz) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  return Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
}

// Milliseconds the zone is ahead of UTC at the given instant.
function offsetMs(date, tz) {
  const p = parts(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

// UTC instant of local midnight for the day containing `date` in `tz`.
exports.startOfDay = (date = new Date(), tz = 'UTC') => {
  const zone = safeZone(tz);
  const p = parts(date, zone);
  return new Date(Date.UTC(p.year, p.month - 1, p.day) - offsetMs(date, zone));
};

// "YYYY-MM-DD" of a date in the zone (used to bucket activity by local day).
exports.dayKey = (date, tz = 'UTC') => {
  const p = parts(date, safeZone(tz));
  return `${p.year}-${p.month}-${p.day}`;
};
