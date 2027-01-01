import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { seedDatabase } from './seed.js';

let server;

async function startServer() {
  try {
    const { usingMemory } = await connectDB();

    if (usingMemory && env.autoSeedMemoryDb) {
      await seedDatabase({ quiet: false });
    }

    const app = createApp();
    server = app.listen(env.port, () => {
      console.log(
        `[API] AgriConnect Lite server running on http://localhost:${env.port} (${env.nodeEnv})`
      );
    });
  } catch (err) {
    console.error('[Startup] Failed to start server:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[Shutdown] Received ${signal}. Closing server gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
