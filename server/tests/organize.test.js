const h = require('./helpers');
const KnowledgeItem = require('../src/models/KnowledgeItem');
const Tag = require('../src/models/Tag');

let alice;
beforeAll(h.connect);
afterAll(h.disconnect);
beforeEach(async () => {
  await h.clear();
  alice = await h.registerUser();
});

const mk = (body) => h.api().post('/api/items').set(h.auth(alice.token)).send(body);
const tagId = async (name) => (await Tag.findOne({ owner: alice.user._id, name }))._id;

describe('list responses', () => {
  it('omits the heavy content field in lists but still searches it and returns it on the detail route', async () => {
    const created = (await mk({ title: 'Long read', content: '<p>needle in the body</p>' })).body.data;
    const list = await h.api().get('/api/items?q=needle').set(h.auth(alice.token));
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].content).toBeUndefined();
    const detail = await h.api().get(`/api/items/${created._id}`).set(h.auth(alice.token));
    expect(detail.body.data.content).toBe('<p>needle in the body</p>');
  });
});

describe('tag management', () => {
  it('renames a tag across all items', async () => {
    await mk({ title: 'a', tags: ['js', 'web'] });
    await mk({ title: 'b', tags: ['js'] });
    const id = await tagId('js');
    const res = await h.api().put(`/api/tags/${id}`).set(h.auth(alice.token)).send({ name: 'JavaScript' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ merged: false });
    expect(res.body.data.tag.name).toBe('javascript');
    const items = await KnowledgeItem.find({ owner: alice.user._id }).sort({ title: 1 });
    expect(items.map((i) => i.tags.slice().sort())).toEqual([['javascript', 'web'], ['javascript']]);
  });

  it('merges into an existing tag without duplicating it on items that had both', async () => {
    await mk({ title: 'both', tags: ['js', 'javascript'] });
    await mk({ title: 'only js', tags: ['js'] });
    const res = await h.api().put(`/api/tags/${await tagId('js')}`).set(h.auth(alice.token)).send({ name: 'javascript' });
    expect(res.body.data.merged).toBe(true);
    const both = await KnowledgeItem.findOne({ title: 'both' });
    expect(both.tags).toEqual(['javascript']);
    expect(await Tag.countDocuments({ owner: alice.user._id })).toBe(1);
  });

  it('deletes a tag and removes it from items', async () => {
    const item = (await mk({ title: 'x', tags: ['temp', 'keep'] })).body.data;
    const res = await h.api().delete(`/api/tags/${await tagId('temp')}`).set(h.auth(alice.token));
    expect(res.status).toBe(200);
    const after = await h.api().get(`/api/items/${item._id}`).set(h.auth(alice.token));
    expect(after.body.data.tags).toEqual(['keep']);
  });

  it('validates names and protects other users’ tags', async () => {
    await mk({ title: 'x', tags: ['mine'] });
    const id = await tagId('mine');
    expect((await h.api().put(`/api/tags/${id}`).set(h.auth(alice.token)).send({ name: 'a,b' })).status).toBe(400);
    expect((await h.api().put(`/api/tags/${id}`).set(h.auth(alice.token)).send({ name: '' })).status).toBe(400);
    const bob = await h.registerUser();
    expect((await h.api().put(`/api/tags/${id}`).set(h.auth(bob.token)).send({ name: 'stolen' })).status).toBe(404);
    expect((await h.api().delete(`/api/tags/${id}`).set(h.auth(bob.token))).status).toBe(404);
    expect(await Tag.exists({ _id: id })).toBeTruthy();
  });
});
