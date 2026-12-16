const h = require('./helpers');
const KnowledgeItem = require('../src/models/KnowledgeItem');

let alice;
let bob;
let aliceItemId;

beforeAll(h.connect);
afterAll(h.disconnect);
beforeEach(async () => {
  await h.clear();
  alice = await h.registerUser();
  bob = await h.registerUser();
  const res = await h.api().post('/api/items').set(h.auth(alice.token)).send({ title: 'Alice private note', tags: ['private'] });
  aliceItemId = res.body.data._id;
});

describe('unauthorised access', () => {
  const routes = [
    ['get', '/api/items'], ['post', '/api/items'], ['get', '/api/items/search?q=a'],
    ['get', '/api/items/507f1f77bcf86cd799439011'], ['put', '/api/items/507f1f77bcf86cd799439011'],
    ['delete', '/api/items/507f1f77bcf86cd799439011'], ['get', '/api/categories'], ['post', '/api/categories'],
    ['get', '/api/tags'], ['get', '/api/auth/me'], ['post', '/api/auth/logout'],
  ];
  it.each(routes)('%s %s needs a token', async (method, url) => {
    const res = await h.api()[method](url);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

describe('cross-user isolation', () => {
  it("cannot read, edit, archive, restore or delete another user's item", async () => {
    const t = bob.token;
    expect((await h.api().get(`/api/items/${aliceItemId}`).set(h.auth(t))).status).toBe(404);
    expect((await h.api().put(`/api/items/${aliceItemId}`).set(h.auth(t)).send({ title: 'hacked' })).status).toBe(404);
    expect((await h.api().patch(`/api/items/${aliceItemId}/archive`).set(h.auth(t))).status).toBe(404);
    expect((await h.api().patch(`/api/items/${aliceItemId}/restore`).set(h.auth(t))).status).toBe(404);
    expect((await h.api().delete(`/api/items/${aliceItemId}`).set(h.auth(t))).status).toBe(404);
    expect((await h.api().delete(`/api/items/${aliceItemId}?permanent=true`).set(h.auth(t))).status).toBe(404);

    const stored = await KnowledgeItem.findById(aliceItemId);
    expect(stored).toBeTruthy();
    expect(stored.title).toBe('Alice private note');
    expect(stored.status).toBe('active');
  });

  it("never shows another user's data in lists, search or tags", async () => {
    const list = await h.api().get('/api/items').set(h.auth(bob.token));
    expect(list.body.data).toHaveLength(0);
    const search = await h.api().get('/api/items/search?q=private').set(h.auth(bob.token));
    expect(search.body.data).toHaveLength(0);
    const tags = await h.api().get('/api/tags').set(h.auth(bob.token));
    expect(tags.body.data).toHaveLength(0);
  });

  it('ignores a client-supplied owner on create and update', async () => {
    const res = await h.api().post('/api/items').set(h.auth(bob.token)).send({ title: 'Mine', owner: alice.user._id });
    expect(res.body.data.owner).toBe(bob.user._id);
    const upd = await h.api().put(`/api/items/${res.body.data._id}`).set(h.auth(bob.token)).send({ owner: alice.user._id, title: 'Still mine' });
    expect(upd.body.data.owner).toBe(bob.user._id);
  });

  it("cannot modify or delete another user's category", async () => {
    const cat = (await h.api().post('/api/categories').set(h.auth(alice.token)).send({ name: 'AliceCat' })).body.data;
    expect((await h.api().put(`/api/categories/${cat._id}`).set(h.auth(bob.token)).send({ name: 'x' })).status).toBe(404);
    expect((await h.api().delete(`/api/categories/${cat._id}`).set(h.auth(bob.token))).status).toBe(404);
  });
});

describe('admin boundary', () => {
  it('forbids normal users from admin routes', async () => {
    expect((await h.api().get('/api/admin/stats').set(h.auth(alice.token))).status).toBe(403);
  });
  it('lets an admin see aggregate counts only', async () => {
    const User = require('../src/models/User');
    await User.updateOne({ _id: alice.user._id }, { role: 'admin' });
    const res = await h.api().get('/api/admin/stats').set(h.auth(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ users: 2, items: 1 });
    // Admin role does not unlock other users' notes
    const bobItem = (await h.api().post('/api/items').set(h.auth(bob.token)).send({ title: 'Bob private' })).body.data._id;
    expect((await h.api().get(`/api/items/${bobItem}`).set(h.auth(alice.token))).status).toBe(404);
  });
});

describe('error handling', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await h.api().get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
  it('returns 400 for malformed JSON', async () => {
    const res = await h.api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/json/i);
  });
  it('exposes a health check', async () => {
    expect((await h.api().get('/api/health')).status).toBe(200);
  });
});
