const jwt = require('jsonwebtoken');
const env = require('../config/env');

exports.signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), tv: user.tokenVersion || 0 }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
exports.verifyToken = (token) => jwt.verify(token, env.jwtSecret);
