// The cloud provider is replaced with an in-memory fake: these tests verify OUR validation,
// ownership and bookkeeping. They do not (and cannot) exercise Cloudinary itself.
jest.mock('../src/services/upload.service', () => {
  const state = { configured: true, uploads: [], destroyed: [] };
  return {
    __state: state,
    isConfigured: () => state.configured,
    uploadBuffer: jest.fn(async (buffer, { ownerId }) => {
      const publicId = `timecapsule/${ownerId}/file${state.uploads.length + 1}`;
      state.uploads.push(publicId);
      return { url: `https://res.example.com/${publicId}`, publicId, resourceType: 'image', size: buffer.length };
    }),
    destroy: jest.fn(async (publicId) => { state.destroyed.push(publicId); }),
  };
});

const h = require('./helpers');
const uploads = require('../src/services/upload.service');

const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n');
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
const EXE = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(64, 0)]); // real binaries contain NUL bytes
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

let alice;
let itemId;
beforeAll(h.connect);
afterAll(h.disconnect);
beforeEach(async () => {
  await h.clear();
  uploads.__state.configured = true;
  uploads.__state.uploads.length = 0;
  uploads.__state.destroyed.length = 0;
  uploads.uploadBuffer.mockClear();
  alice = await h.registerUser();
  itemId = (await h.api().post('/api/items').set(h.auth(alice.token)).send({ title: 'With files' })).body.data._id;
});

const upload = (buf, filename, contentType, id = itemId, token = alice.token) =>
  h.api().post(`/api/items/${id}/attachments`).set(h.auth(token)).attach('file', buf, { filename, contentType });

describe('attachments', () => {
  it('stores a valid PDF and records it on the item', async () => {
    const res = await upload(PDF, 'notes.pdf', 'application/pdf');
    expect(res.status).toBe(201);
    expect(res.body.data.attachments).toHaveLength(1);
    expect(res.body.data.attachments[0]).toMatchObject({ name: 'notes.pdf', mimeType: 'application/pdf' });
    expect(res.body.data.attachments[0]._id).toBeTruthy();
    expect(uploads.uploadBuffer).toHaveBeenCalledWith(expect.any(Buffer), { ownerId: alice.user._id, resourceType: 'image' });
  });

  it('accepts images and plain text', async () => {
    expect((await upload(PNG, 'a.png', 'image/png')).status).toBe(201);
    expect((await upload(Buffer.from('just some notes\nline two'), 'n.txt', 'text/plain')).status).toBe(201);
  });

  it('judges the real bytes, not the claimed type or extension', async () => {
    const fakeImage = await upload(EXE, 'photo.png', 'image/png');
    expect(fakeImage.status).toBe(400);
    expect((await upload(SVG, 'logo.svg', 'image/svg+xml')).status).toBe(400);
    expect((await upload(SVG, 'logo.png', 'image/png')).status).toBe(400); // renamed SVG is still refused
    expect((await upload(Buffer.from('<!DOCTYPE html><script>alert(1)</script>'), 'x.txt', 'text/plain')).status).toBe(400);
    expect(uploads.uploadBuffer).not.toHaveBeenCalled();
  });

  it('uploads with an explicit resource type chosen from the verified type', async () => {
    await upload(PDF, 'a.pdf', 'application/pdf');
    await upload(Buffer.from('plain notes'), 'n.txt', 'text/plain');
    expect(uploads.uploadBuffer.mock.calls[0][1].resourceType).toBe('image');
    expect(uploads.uploadBuffer.mock.calls[1][1].resourceType).toBe('raw');
  });

  it('records the detected type even when the client lies the other way', async () => {
    const res = await upload(PDF, 'sneaky.txt', 'text/plain');
    expect(res.body.data.attachments[0].mimeType).toBe('application/pdf');
  });

  it('rejects files over 5 MB with 413', async () => {
    const big = Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024 + 10)]);
    const res = await upload(big, 'big.pdf', 'application/pdf');
    expect(res.status).toBe(413);
  });

  it('rejects a request with no file', async () => {
    const res = await h.api().post(`/api/items/${itemId}/attachments`).set(h.auth(alice.token)).field('x', 'y');
    expect(res.status).toBe(400);
  });

  it('allows at most 5 attachments per item', async () => {
    for (let i = 0; i < 5; i += 1) expect((await upload(PDF, `f${i}.pdf`, 'application/pdf')).status).toBe(201);
    expect((await upload(PDF, 'six.pdf', 'application/pdf')).status).toBe(400);
  });

  it('sanitises the stored filename', async () => {
    const res = await upload(PDF, '../../etc/pass<script>wd.pdf', 'application/pdf');
    expect(res.status).toBe(201);
    expect(res.body.data.attachments[0].name).not.toMatch(/[\\/<>]/);
  });

  it('returns 503 when uploads are not configured', async () => {
    uploads.__state.configured = false;
    const res = await upload(PDF, 'a.pdf', 'application/pdf');
    expect(res.status).toBe(503);
    expect(res.body.message).toMatch(/not configured/);
  });

  it('does not leak a stack trace for handled 5xx errors, even in development mode', async () => {
    const env = require('../src/config/env');
    const original = env.nodeEnv;
    env.nodeEnv = 'development'; // the stack is only ever added in development
    try {
      uploads.__state.configured = false;
      const res = await upload(PDF, 'a.pdf', 'application/pdf');
      expect(res.status).toBe(503);
      expect(res.body.stack).toBeUndefined();
    } finally {
      env.nodeEnv = original;
    }
  });

  it('requires authentication and ownership', async () => {
    expect((await h.api().post(`/api/items/${itemId}/attachments`).attach('file', PDF, 'a.pdf')).status).toBe(401);
    const bob = await h.registerUser();
    expect((await upload(PDF, 'a.pdf', 'application/pdf', itemId, bob.token)).status).toBe(404);
    expect(uploads.uploadBuffer).not.toHaveBeenCalled();
  });

  it('does not allow uploads to an item in the recycle bin', async () => {
    await h.api().delete(`/api/items/${itemId}`).set(h.auth(alice.token));
    expect((await upload(PDF, 'a.pdf', 'application/pdf')).status).toBe(404);
  });

  it('removes an attachment and deletes the stored file', async () => {
    const added = await upload(PDF, 'a.pdf', 'application/pdf');
    const att = added.body.data.attachments[0];
    const res = await h.api().delete(`/api/items/${itemId}/attachments/${att._id}`).set(h.auth(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.data.attachments).toHaveLength(0);
    expect(uploads.__state.destroyed).toContain(att.publicId);
  });

  it("cannot remove another user's attachment", async () => {
    const att = (await upload(PDF, 'a.pdf', 'application/pdf')).body.data.attachments[0];
    const bob = await h.registerUser();
    const res = await h.api().delete(`/api/items/${itemId}/attachments/${att._id}`).set(h.auth(bob.token));
    expect(res.status).toBe(404);
    expect(uploads.__state.destroyed).toHaveLength(0);
  });

  it('deletes stored files when the item is permanently deleted', async () => {
    const att = (await upload(PDF, 'a.pdf', 'application/pdf')).body.data.attachments[0];
    await h.api().delete(`/api/items/${itemId}?permanent=true`).set(h.auth(alice.token));
    expect(uploads.__state.destroyed).toContain(att.publicId);
  });
});
