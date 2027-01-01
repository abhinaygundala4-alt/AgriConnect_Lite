import mongoose from 'mongoose';
import { env } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  // Invalid MongoDB ObjectId
  if (err instanceof mongoose.Error.CastError && err.kind === 'ObjectId') {
    statusCode = 400;
    message = `Invalid identifier provided for ${err.path}`;
    details = undefined;
  }

  // Mongoose schema validation error
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = details[0]?.message || 'Database validation failed';
  }

  // Duplicate unique index (e.g., email already exists)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `An account with this ${duplicateField} already exists.`;
    details = undefined;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired. Please log in again.';
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON in request body.';
  }

  if (statusCode >= 500 && !env.isProduction) {
    console.error('[Error]', err);
  } else if (statusCode >= 500) {
    console.error('[Error]', err.message);
  }

  const payload = {
    success: false,
    message: statusCode >= 500 && env.isProduction ? 'Internal server error' : message,
  };

  if (details) {
    payload.details = details;
  }

  res.status(statusCode).json(payload);
}
