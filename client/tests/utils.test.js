import { greeting, timeAgo, weekdayShort, formatDate } from '../src/utils/date';
import { validateEmail, validatePassword, validateName, fieldErrorsFromApi } from '../src/utils/validators';

describe('timeAgo', () => {
  const now = new Date('2026-03-10T12:00:00Z');
  const ago = (ms) => new Date(now - ms).toISOString();
  const DAY = 86400000;
  it.each([
    [30 * 1000, 'just now'],
    [5 * 60 * 1000, '5 minutes ago'],
    [60 * 60 * 1000, '1 hour ago'],
    [3 * DAY, '3 days ago'],
    [42 * DAY, '6 weeks ago'],
    [90 * DAY, '3 months ago'],
    [400 * DAY, '1 year ago'],
  ])('%i ms -> %s', (ms, expected) => expect(timeAgo(ago(ms), now)).toBe(expected));
});

describe('date helpers', () => {
  it('greets by hour', () => {
    expect(greeting(8)).toBe('Good morning');
    expect(greeting(14)).toBe('Good afternoon');
    expect(greeting(20)).toBe('Good evening');
  });
  it('formats in the requested timezone', () => {
    expect(formatDate('2026-03-10T20:30:00Z', 'Asia/Kolkata')).toBe('Mar 11, 2026');
    expect(formatDate('2026-03-10T20:30:00Z', 'America/Los_Angeles')).toBe('Mar 10, 2026');
  });
  it('gets weekday from a day key without drifting', () => {
    expect(weekdayShort('2026-03-10')).toBe('Tue');
  });
});

describe('validators', () => {
  it('validates email', () => {
    expect(validateEmail('')).toBeTruthy();
    expect(validateEmail('nope')).toBeTruthy();
    expect(validateEmail('a@b.co')).toBe('');
  });
  it('validates password like the server', () => {
    expect(validatePassword('short1')).toMatch(/8 characters/);
    expect(validatePassword('12345678')).toMatch(/letter/);
    expect(validatePassword('abcdefgh')).toMatch(/number/);
    expect(validatePassword('abcdefg1')).toBe('');
  });
  it('validates name', () => {
    expect(validateName('A')).toBeTruthy();
    expect(validateName('Ada')).toBe('');
  });
  it('maps API errors to fields', () => {
    expect(fieldErrorsFromApi({ errors: [{ field: 'email', message: 'bad' }] })).toEqual({ email: 'bad' });
    expect(fieldErrorsFromApi({})).toEqual({});
  });
});
