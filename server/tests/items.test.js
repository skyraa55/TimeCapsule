const h = require('./helpers');
const Tag = require('../src/models/Tag');
const ActivityLog = require('../src/models/ActivityLog');
const KnowledgeItem = require('../src/models/KnowledgeItem');

let token;
beforeAll(h.connect);
afterAll(h.disconnect);
beforeEach(async () => {
  await h.clear();
  ({ token } = await h.registerUser());
});

const create = (body, t = token) => h.api().post('/api/items').set(h.auth(t)).send(body);

describe('capture and CRUD', () => {
  it('captures an item with only a title', async () => {
    const res = await create({ title: 'Read about spaced repetition' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ title: 'Read about spaced repetition', type: 'note', status: 'active', priority: 'medium' });
    expect(res.body.data.nextReviewAt).toBeTruthy();
  });

  it('derives a title from content or url when none is given', async () => {
    const a = await create({ content: '<p>Remember to look at <b>CRDTs</b></p>' });
    expect(a.body.data.title).toBe('Remember to look at CRDTs');
    const b = await create({ type: 'link', url: 'https://example.com/post' });
    expect(b.body.data.title).toBe('https://example.com/post');
  });

  it('rejects an empty capture, a bad type and a link without a url', async () => {
    expect((await create({})).status).toBe(400);
    expect((await create({ title: 'x', type: 'video' })).status).toBe(400);
    expect((await create({ title: 'x', type: 'link' })).status).toBe(400);
    expect((await create({ title: 'x', url: 'javascript:alert(1)' })).status).toBe(400);
  });

  it('normalises tags, creates Tag records and avoids duplicates', async () => {
    const res = await create({ title: 'Tagged', tags: ['React', ' react ', 'Node'] });
    expect(res.body.data.tags).toEqual(['react', 'node']);
    await create({ title: 'Tagged 2', tags: ['react'] });
    expect(await Tag.countDocuments()).toBe(2);
  });

  it('sanitises rich-text content (XSS)', async () => {
    const res = await create({ title: 'xss', content: '<p>hi</p><script>alert(1)</script><img src=x onerror=alert(1)>' });
    expect(res.body.data.content).toBe('<p>hi</p>');
  });

  it('reads, updates and records activity', async () => {
    const { body } = await create({ title: 'Original' });
    const id = body.data._id;
    const upd = await h.api().put(`/api/items/${id}`).set(h.auth(token)).send({ title: 'Changed', priority: 'high' });
    expect(upd.status).toBe(200);
    expect(upd.body.data).toMatchObject({ title: 'Changed', priority: 'high' });
    const get = await h.api().get(`/api/items/${id}`).set(h.auth(token));
    expect(get.body.data.title).toBe('Changed');
    const actions = (await ActivityLog.find({ item: id })).map((a) => a.action).sort();
    expect(actions).toEqual(['created', 'updated']);
  });

  it('refuses a category the user does not own', async () => {
    const other = await h.registerUser();
    const cat = await h.api().post('/api/categories').set(h.auth(other.token)).send({ name: 'Secret' });
    const res = await create({ title: 'x', category: cat.body.data._id });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an invalid id and 404 for a missing one', async () => {
    expect((await h.api().get('/api/items/not-an-id').set(h.auth(token))).status).toBe(400);
    expect((await h.api().get('/api/items/507f1f77bcf86cd799439011').set(h.auth(token))).status).toBe(404);
  });
});

describe('archive, restore, recycle bin', () => {
  it('archives and restores', async () => {
    const id = (await create({ title: 'A' })).body.data._id;
    const arch = await h.api().patch(`/api/items/${id}/archive`).set(h.auth(token));
    expect(arch.body.data.status).toBe('archived');
    expect((await h.api().patch(`/api/items/${id}/archive`).set(h.auth(token))).status).toBe(409);

    const active = await h.api().get('/api/items').set(h.auth(token));
    expect(active.body.data).toHaveLength(0);
    const archived = await h.api().get('/api/items?status=archived').set(h.auth(token));
    expect(archived.body.data).toHaveLength(1);

    const rest = await h.api().patch(`/api/items/${id}/restore`).set(h.auth(token));
    expect(rest.body.data.status).toBe('active');
    expect((await h.api().patch(`/api/items/${id}/restore`).set(h.auth(token))).status).toBe(409);
  });

  it('soft-deletes, restores, then permanently deletes only when asked', async () => {
    const id = (await create({ title: 'Bin me' })).body.data._id;
    const del = await h.api().delete(`/api/items/${id}`).set(h.auth(token));
    expect(del.status).toBe(200);
    expect(del.body.data.permanent).toBe(false);
    expect(await KnowledgeItem.countDocuments({ _id: id })).toBe(1);

    expect((await h.api().get('/api/items?status=deleted').set(h.auth(token))).body.data).toHaveLength(1);
    expect((await h.api().put(`/api/items/${id}`).set(h.auth(token)).send({ title: 'nope' })).status).toBe(404);

    expect((await h.api().patch(`/api/items/${id}/restore`).set(h.auth(token))).body.data.status).toBe('active');

    await h.api().delete(`/api/items/${id}`).set(h.auth(token));
    const perm = await h.api().delete(`/api/items/${id}?permanent=true`).set(h.auth(token));
    expect(perm.body.data.permanent).toBe(true);
    expect(await KnowledgeItem.countDocuments({ _id: id })).toBe(0);
  });
});

describe('search, filters, sorting, pagination', () => {
  beforeEach(async () => {
    await create({ title: 'Intro to GraphQL', description: 'API query language', type: 'article', tags: ['api', 'web'], priority: 'high' });
    await create({ title: 'Docker notes', content: '<p>containers and GRAPHQL gateway</p>', type: 'note', tags: ['devops'], priority: 'low' });
    await create({ title: 'Startup idea', type: 'idea', tags: ['web'], priority: 'medium' });
  });

  it('searches title, description and content case-insensitively', async () => {
    const res = await h.api().get('/api/items/search?q=graphql').set(h.auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.map((i) => i.title).sort()).toEqual(['Docker notes', 'Intro to GraphQL']);
  });

  it('requires every search word to match', async () => {
    const res = await h.api().get('/api/items/search?q=graphql%20gateway').set(h.auth(token));
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Docker notes');
  });

  it('treats regex characters in the query literally', async () => {
    const res = await h.api().get('/api/items/search?q=.*').set(h.auth(token));
    expect(res.body.data).toHaveLength(0);
  });

  it('requires q on /search', async () => {
    expect((await h.api().get('/api/items/search').set(h.auth(token))).status).toBe(400);
  });

  it('filters by type, priority and tags', async () => {
    const t = await h.api().get('/api/items?type=idea').set(h.auth(token));
    expect(t.body.data).toHaveLength(1);
    const p = await h.api().get('/api/items?priority=high').set(h.auth(token));
    expect(p.body.data[0].title).toBe('Intro to GraphQL');
    const g = await h.api().get('/api/items?tags=web').set(h.auth(token));
    expect(g.body.data).toHaveLength(2);
    const both = await h.api().get('/api/items?tags=web,api').set(h.auth(token));
    expect(both.body.data).toHaveLength(1);
  });

  it('rejects invalid filter values', async () => {
    expect((await h.api().get('/api/items?type=bogus').set(h.auth(token))).status).toBe(400);
    expect((await h.api().get('/api/items?sort=hack').set(h.auth(token))).status).toBe(400);
    expect((await h.api().get('/api/items?limit=1000').set(h.auth(token))).status).toBe(400);
  });

  it('filters by category', async () => {
    const cat = (await h.api().post('/api/categories').set(h.auth(token)).send({ name: 'Tech' })).body.data;
    await create({ title: 'Categorised', category: cat._id });
    const res = await h.api().get(`/api/items?category=${cat._id}`).set(h.auth(token));
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].category.name).toBe('Tech');
  });

  it('sorts and paginates', async () => {
    const asc = await h.api().get('/api/items?sort=title').set(h.auth(token));
    expect(asc.body.data.map((i) => i.title)).toEqual(['Docker notes', 'Intro to GraphQL', 'Startup idea']);
    const page = await h.api().get('/api/items?sort=title&limit=2&page=2').set(h.auth(token));
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });
});
