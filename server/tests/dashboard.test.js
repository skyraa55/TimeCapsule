const h = require('./helpers');
const KnowledgeItem = require('../src/models/KnowledgeItem');
const ActivityLog = require('../src/models/ActivityLog');
const { startOfDay, dayKey, isValidTimezone } = require('../src/utils/time');

let alice;
beforeAll(h.connect);
afterAll(h.disconnect);
beforeEach(async () => {
  await h.clear();
  alice = await h.registerUser();
});

const make = async (title, extra = {}) => {
  const res = await h.api().post('/api/items').set(h.auth(alice.token)).send({ title });
  if (Object.keys(extra).length) await KnowledgeItem.updateOne({ _id: res.body.data._id }, extra);
  return res.body.data._id;
};
const rediscover = (t = alice.token) => h.api().get('/api/items/rediscover').set(h.auth(t));

describe('time helpers', () => {
  it('computes local midnight and day keys across timezones', () => {
    const instant = new Date('2026-03-10T20:30:00Z');
    expect(startOfDay(instant, 'UTC').toISOString()).toBe('2026-03-10T00:00:00.000Z');
    expect(startOfDay(instant, 'Asia/Kolkata').toISOString()).toBe('2026-03-10T18:30:00.000Z'); // IST is UTC+5:30, already Mar 11 locally
    expect(dayKey(instant, 'Asia/Kolkata')).toBe('2026-03-11');
    expect(dayKey(instant, 'America/Los_Angeles')).toBe('2026-03-10');
  });
  it('validates timezone names', () => {
    expect(isValidTimezone('Asia/Kolkata')).toBe(true);
    expect(isValidTimezone('Mars/Olympus')).toBe(false);
  });
  it('rejects an unknown timezone on the profile endpoint', async () => {
    const res = await h.api().put('/api/auth/profile').set(h.auth(alice.token)).send({ preferences: { timezone: 'Mars/Olympus' } });
    expect(res.status).toBe(400);
  });
});

describe('daily rediscovery', () => {
  it('returns an empty list for a new user', async () => {
    const res = await rediscover();
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('returns at most three items and prefers older, never-reviewed ones', async () => {
    const old = await make('Old unreviewed', { createdAt: new Date(Date.now() - 40 * 86400000) });
    const mid = await make('Mid unreviewed', { createdAt: new Date(Date.now() - 20 * 86400000) });
    const newest = await make('New unreviewed');
    const reviewed = await make('Old but reviewed', { createdAt: new Date(Date.now() - 60 * 86400000), reviewCount: 3 });
    const res = await rediscover();
    const ids = res.body.data.map((i) => i._id);
    expect(ids).toHaveLength(3);
    expect(ids).toEqual([old, mid, newest]);
    expect(ids).not.toContain(reviewed);
  });

  it('keeps the same set for the whole day instead of reshuffling', async () => {
    for (let i = 0; i < 6; i += 1) await make(`Item ${i}`, { createdAt: new Date(Date.now() - (30 - i) * 86400000) });
    const first = (await rediscover()).body.data.map((i) => i._id);
    const second = (await rediscover()).body.data.map((i) => i._id);
    expect(second).toEqual(first);
  });

  it('shows different items the next day when others are available', async () => {
    for (let i = 0; i < 6; i += 1) await make(`Item ${i}`, { createdAt: new Date(Date.now() - (30 - i) * 86400000) });
    const day1 = (await rediscover()).body.data.map((i) => i._id);
    // Pretend day 1 happened yesterday.
    await KnowledgeItem.updateMany({ _id: { $in: day1 } }, { lastResurfacedAt: new Date(Date.now() - 26 * 3600000) });
    const day2 = (await rediscover()).body.data.map((i) => i._id);
    expect(day2).toHaveLength(3);
    expect(day2.filter((id) => day1.includes(id))).toHaveLength(0);
  });

  it('skips archived, deleted and dismissed items and other users’ items', async () => {
    const archived = await make('Archived');
    await h.api().patch(`/api/items/${archived}/archive`).set(h.auth(alice.token));
    const deleted = await make('Deleted');
    await h.api().delete(`/api/items/${deleted}`).set(h.auth(alice.token));
    const dismissed = await make('Dismissed');
    expect((await h.api().patch(`/api/items/${dismissed}/dismiss`).set(h.auth(alice.token))).status).toBe(200);
    const visible = await make('Visible');
    const bob = await h.registerUser();
    await h.api().post('/api/items').set(h.auth(bob.token)).send({ title: 'Bob item' });

    const ids = (await rediscover()).body.data.map((i) => i._id);
    expect(ids).toEqual([visible]);
  });

  it('removes a dismissed item from today’s set and records resurfacing activity', async () => {
    const a = await make('A');
    await make('B');
    const first = (await rediscover()).body.data.map((i) => i._id);
    expect(first).toContain(a);
    await h.api().patch(`/api/items/${a}/dismiss`).set(h.auth(alice.token));
    const after = (await rediscover()).body.data.map((i) => i._id);
    expect(after).not.toContain(a);
    expect(await ActivityLog.countDocuments({ owner: alice.user._id, action: 'resurfaced' })).toBeGreaterThanOrEqual(2);
  });

  it('cannot dismiss another user’s item', async () => {
    const id = await make('Mine');
    const bob = await h.registerUser();
    expect((await h.api().patch(`/api/items/${id}/dismiss`).set(h.auth(bob.token))).status).toBe(404);
  });

  it('requires authentication', async () => {
    expect((await h.api().get('/api/items/rediscover')).status).toBe(401);
  });
});

describe('analytics', () => {
  it('returns overview counts scoped to the user', async () => {
    await make('One');
    await make('Two', { reviewCount: 2 });
    const archived = await make('Three');
    await h.api().patch(`/api/items/${archived}/archive`).set(h.auth(alice.token));
    const bob = await h.registerUser();
    await h.api().post('/api/items').set(h.auth(bob.token)).send({ title: 'Bob' });

    const res = await h.api().get('/api/analytics/overview').set(h.auth(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      totalItems: 2, archivedItems: 1, reviewedItems: 1, dueForReview: 2, savedThisWeek: 2, reviewCompletionRate: 50,
    });
  });

  it('returns 7 daily buckets including empty days', async () => {
    await make('Today one');
    await make('Today two');
    const res = await h.api().get('/api/analytics/activity').set(h.auth(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(7);
    expect(res.body.data[6]).toMatchObject({ saved: 2, reviewed: 0 });
    expect(res.body.data[0]).toMatchObject({ saved: 0, reviewed: 0 });
    expect(res.body.data.map((d) => d.date)).toEqual([...res.body.data.map((d) => d.date)].sort());
  });

  it('counts activity by the user’s local day', async () => {
    await h.api().put('/api/auth/profile').set(h.auth(alice.token)).send({ preferences: { timezone: 'Pacific/Kiritimati' } }); // UTC+14
    await make('Local day');
    const res = await h.api().get('/api/analytics/activity?days=3').set(h.auth(alice.token));
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data[2].date).toBe(dayKey(new Date(), 'Pacific/Kiritimati'));
    expect(res.body.data[2].saved).toBe(1);
  });

  it('validates the days parameter and requires auth', async () => {
    expect((await h.api().get('/api/analytics/activity?days=500').set(h.auth(alice.token))).status).toBe(400);
    expect((await h.api().get('/api/analytics/overview')).status).toBe(401);
  });
});
