const h = require('./helpers');
const { outbox } = require('../src/utils/mailer');
const User = require('../src/models/User');
const Category = require('../src/models/Category');

beforeAll(h.connect);
afterAll(h.disconnect);
beforeEach(h.clear);

describe('registration', () => {
  it('registers a user, hashes the password and never returns it', async () => {
    const res = await h.api().post('/api/auth/register').send({ name: 'Ada', email: 'Ada@Example.com', password: 'Password123' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('ada@example.com');
    expect(res.body.data.user.password).toBeUndefined();

    const stored = await User.findOne({ email: 'ada@example.com' }).select('+password');
    expect(stored.password).not.toBe('Password123');
    expect(stored.password.startsWith('$2')).toBe(true);
  });

  it('creates default categories for the new user', async () => {
    const { user } = await h.registerUser();
    expect(await Category.countDocuments({ owner: user._id })).toBe(4);
  });

  it('rejects a duplicate email with 409', async () => {
    const { credentials } = await h.registerUser();
    const res = await h.api().post('/api/auth/register').send(credentials);
    expect(res.status).toBe(409);
  });

  it('rejects invalid input with field-level errors', async () => {
    const res = await h.api().post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('ignores a client-supplied role (no self-made admins)', async () => {
    const res = await h.api().post('/api/auth/register').send({ name: 'Eve', email: 'eve@example.com', password: 'Password123', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('user');
  });
});

describe('login', () => {
  it('logs in with valid credentials', async () => {
    const { credentials } = await h.registerUser();
    const res = await h.api().post('/api/auth/login').send({ email: credentials.email, password: credentials.password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    const { credentials } = await h.registerUser();
    const wrongPw = await h.api().post('/api/auth/login').send({ email: credentials.email, password: 'Wrong12345' });
    const unknown = await h.api().post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Password123' });
    expect(wrongPw.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPw.body.message).toBe(unknown.body.message);
  });

  it('is not vulnerable to NoSQL operator injection', async () => {
    await h.registerUser();
    const res = await h.api().post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    expect(res.status).toBe(400);
  });
});

describe('protected access and logout', () => {
  it('blocks requests without a token', async () => {
    const res = await h.api().get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('blocks malformed and forged tokens', async () => {
    expect((await h.api().get('/api/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
    const jwt = require('jsonwebtoken');
    const forged = jwt.sign({ sub: '507f1f77bcf86cd799439011', tv: 0 }, 'another-secret-another-secret-123');
    expect((await h.api().get('/api/auth/me').set('Authorization', `Bearer ${forged}`)).status).toBe(401);
  });

  it('returns the current user', async () => {
    const { token, user } = await h.registerUser();
    const res = await h.api().get('/api/auth/me').set(h.auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.user._id).toBe(user._id);
  });

  it('invalidates the token after logout', async () => {
    const { token } = await h.registerUser();
    expect((await h.api().post('/api/auth/logout').set(h.auth(token))).status).toBe(200);
    expect((await h.api().get('/api/auth/me').set(h.auth(token))).status).toBe(401);
  });
});

describe('profile', () => {
  it('updates name and preferences, ignoring unknown fields', async () => {
    const { token } = await h.registerUser();
    const res = await h.api().put('/api/auth/profile').set(h.auth(token))
      .send({ name: 'New Name', role: 'admin', preferences: { timezone: 'Asia/Kolkata', theme: 'dark' } });
    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('New Name');
    expect(res.body.data.user.preferences.timezone).toBe('Asia/Kolkata');
    expect(res.body.data.user.role).toBe('user');
  });

  it('rejects an invalid theme', async () => {
    const { token } = await h.registerUser();
    const res = await h.api().put('/api/auth/profile').set(h.auth(token)).send({ preferences: { theme: 'neon' } });
    expect(res.status).toBe(400);
  });
});

describe('password reset', () => {
  beforeEach(() => { outbox.length = 0; });

  it('answers identically for known and unknown emails', async () => {
    const { credentials } = await h.registerUser();
    const a = await h.api().post('/api/auth/forgot-password').send({ email: credentials.email });
    const b = await h.api().post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(a.body).toEqual(b.body);
    expect(outbox).toHaveLength(1);
  });

  it('resets the password with a valid token, once, and revokes old sessions', async () => {
    const { token, credentials } = await h.registerUser();
    await h.api().post('/api/auth/forgot-password').send({ email: credentials.email });
    const resetToken = outbox[0].text.match(/token=([a-f0-9]+)/)[1];

    const ok = await h.api().post('/api/auth/reset-password').send({ token: resetToken, password: 'BrandNew123' });
    expect(ok.status).toBe(200);
    expect((await h.api().post('/api/auth/login').send({ email: credentials.email, password: 'BrandNew123' })).status).toBe(200);
    expect((await h.api().get('/api/auth/me').set(h.auth(token))).status).toBe(401);

    const reuse = await h.api().post('/api/auth/reset-password').send({ token: resetToken, password: 'Another123' });
    expect(reuse.status).toBe(400);
  });

  it('rejects an invalid token', async () => {
    const res = await h.api().post('/api/auth/reset-password').send({ token: 'a'.repeat(64), password: 'BrandNew123' });
    expect(res.status).toBe(400);
  });
});
