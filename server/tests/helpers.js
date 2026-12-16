const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');

let memoryServer;

// Uses MONGODB_URI_TEST when provided (any real MongoDB); otherwise starts mongodb-memory-server.
exports.connect = async () => {
  let uri = process.env.MONGODB_URI_TEST;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((m) => m.init().catch(() => {})));
};

exports.clear = async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
};

exports.disconnect = async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
};

exports.api = () => request(app);

let counter = 0;
exports.registerUser = async (overrides = {}) => {
  counter += 1;
  const body = { name: 'Test User', email: `user${counter}-${Date.now()}@example.com`, password: 'Password123', ...overrides };
  const res = await request(app).post('/api/auth/register').send(body);
  return { token: res.body.data.token, user: res.body.data.user, credentials: body };
};

exports.auth = (token) => ({ Authorization: `Bearer ${token}` });
