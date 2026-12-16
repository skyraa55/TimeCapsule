const h = require('./helpers');

let token;
beforeAll(h.connect);
afterAll(h.disconnect);
beforeEach(async () => {
  await h.clear();
  ({ token } = await h.registerUser());
});

describe('categories', () => {
  it('lists defaults with item counts', async () => {
    const list = await h.api().get('/api/categories').set(h.auth(token));
    expect(list.status).toBe(200);
    expect(list.body.data.map((c) => c.name)).toEqual(['Ideas', 'Learning', 'Personal', 'Work']);
    const learning = list.body.data.find((c) => c.name === 'Learning');
    await h.api().post('/api/items').set(h.auth(token)).send({ title: 'x', category: learning._id });
    const after = await h.api().get('/api/categories').set(h.auth(token));
    expect(after.body.data.find((c) => c.name === 'Learning').itemCount).toBe(1);
  });

  it('creates, renames, rejects duplicates, validates colour', async () => {
    const created = await h.api().post('/api/categories').set(h.auth(token)).send({ name: 'Finance', color: '#112233' });
    expect(created.status).toBe(201);
    expect((await h.api().post('/api/categories').set(h.auth(token)).send({ name: 'Finance' })).status).toBe(409);
    expect((await h.api().post('/api/categories').set(h.auth(token)).send({ name: 'Bad', color: 'red' })).status).toBe(400);
    const renamed = await h.api().put(`/api/categories/${created.body.data._id}`).set(h.auth(token)).send({ name: 'Money' });
    expect(renamed.body.data.name).toBe('Money');
    expect((await h.api().put(`/api/categories/${created.body.data._id}`).set(h.auth(token)).send({ name: 'Work' })).status).toBe(409);
  });

  it('un-categorises items when a category is deleted', async () => {
    const cat = (await h.api().post('/api/categories').set(h.auth(token)).send({ name: 'Temp' })).body.data;
    const item = (await h.api().post('/api/items').set(h.auth(token)).send({ title: 'x', category: cat._id })).body.data;
    expect((await h.api().delete(`/api/categories/${cat._id}`).set(h.auth(token))).status).toBe(200);
    const after = await h.api().get(`/api/items/${item._id}`).set(h.auth(token));
    expect(after.body.data.category).toBeNull();
  });
});

describe('tags', () => {
  it('lists tags with usage counts', async () => {
    await h.api().post('/api/items').set(h.auth(token)).send({ title: 'a', tags: ['js', 'web'] });
    await h.api().post('/api/items').set(h.auth(token)).send({ title: 'b', tags: ['js'] });
    const res = await h.api().get('/api/tags').set(h.auth(token));
    expect(res.body.data.map((t) => [t.name, t.itemCount])).toEqual([['js', 2], ['web', 1]]);
  });
});
