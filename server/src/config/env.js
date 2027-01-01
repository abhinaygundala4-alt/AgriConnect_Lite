import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required in production.');
}

if (isProduction && !process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI environment variable is required in production.');
}

const rawClientUrls = process.env.CLIENT_URL || 'http://localhost:5173';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agriconnect_lite',
  useMemoryDb: process.env.USE_MEMORY_DB === 'true',
  autoSeedMemoryDb: process.env.AUTO_SEED_MEMORY_DB !== 'false',
  jwtSecret:
    process.env.JWT_SECRET || 'dev-only-insecure-secret-change-in-production-min-32-chars',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: rawClientUrls
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean),
};
