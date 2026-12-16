const http = require('http');
const { createApp } = require('./app');
const { connectDB, sanitizeUriForLog } = require('./config/db');
const { initSocket } = require('./socket');
const { seedDatabase } = require('./seeds/seedData');
const env = require('./config/env');

async function start() {
  const { isInMemory, mode } = await connectDB();
  const label =
    mode === 'local-persistent'
      ? 'persistent local dev MongoDB (.data/mongodb)'
      : isInMemory
        ? 'in-memory dev instance'
        : sanitizeUriForLog(env.MONGODB_URI);
  console.log(`Connected to MongoDB (${label})`);

  if (isInMemory) {
    await seedDatabase();
  }

  const app = createApp();
  const server = http.createServer(app);
  const io = initSocket(server);
  app.set('io', io);

  server.listen(env.PORT, () => {
    console.log(`IndiaCompanion backend listening on http://localhost:${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start IndiaCompanion backend:', err);
  process.exit(1);
});
