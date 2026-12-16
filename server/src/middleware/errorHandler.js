const ApiError = require('../utils/ApiError');
const env = require('../config/env');

exports.notFound = (req, res, next) => next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.isOperational ? err.message : 'Something went wrong';
  let errors = err.errors;

  if (err.name === 'ValidationError' && err.errors && !err.isOperational) {
    status = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    message = 'A record with these details already exists';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  } else if (err.name === 'MulterError') {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (5 MB maximum)' : 'Upload failed: send one file in the "file" field';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body too large';
  }

  if (status >= 500 && !err.isOperational) console.error(err); // expected 5xx (e.g. uploads not configured) aren't bugs

  const body = { success: false, message };
  if (errors) body.errors = errors;
  if (env.nodeEnv === 'development' && status >= 500 && !err.isOperational) body.stack = err.stack; // never for handled errors
  res.status(status).json(body);
};
