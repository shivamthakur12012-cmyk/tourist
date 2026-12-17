const dns = require('dns');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const mongoose = require('mongoose');
const env = require('./env');

const LOCAL_PERSISTENT_PORT = 27018;
const LOCAL_PERSISTENT_URI = `mongodb://127.0.0.1:${LOCAL_PERSISTENT_PORT}/indiacompanion`;

let memoryServer = null;

function sanitizeUriForLog(uri) {
  return String(uri || '').replace(/:\/\/([^:@]+):([^@]+)@/, '://$1:***@');
}

async function tryConnect(uri, timeoutMs = 3000) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: timeoutMs });
}

async function ensurePersistentLocalMongod() {
  try {
    await tryConnect(LOCAL_PERSISTENT_URI, 800);
    return { mode: 'local-persistent', uri: LOCAL_PERSISTENT_URI };
  } catch {
    // Not running yet — start persistent local mongod backed by backend/.data/mongodb
  }

  const dataDir = path.resolve(__dirname, '../../.data/mongodb');
  fs.mkdirSync(dataDir, { recursive: true });

  const { MongoBinary } = require('mongodb-memory-server-core');
  const mongodBin = await MongoBinary.getPath();

  const child = spawn(
    mongodBin,
    ['--dbpath', dataDir, '--port', String(LOCAL_PERSISTENT_PORT), '--bind_ip', '127.0.0.1'],
    {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    }
  );
  child.unref();

  let lastErr;
  for (let attempt = 0; attempt < 15; attempt++) {
    try {
      await new Promise((resolve) => setTimeout(resolve, 350));
      await tryConnect(LOCAL_PERSISTENT_URI, 1000);
      return { mode: 'local-persistent', uri: LOCAL_PERSISTENT_URI };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Timed out waiting for local persistent MongoDB');
}

async function connectDB(uri = env.MONGODB_URI) {
  mongoose.set('strictQuery', true);
  try {
    await tryConnect(uri, 3000);
    return { connection: mongoose.connection, isInMemory: false, mode: 'primary' };
  } catch (firstErr) {
    // On Windows, Node's c-ares DNS often fails SRV lookup (querySrv ECONNREFUSED); retry with public DNS
    if (String(uri).startsWith('mongodb+srv://') && /querySrv|ECONNREFUSED|EREFUSED/i.test(firstErr.message)) {
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        await tryConnect(uri, 4000);
        return { connection: mongoose.connection, isInMemory: false, mode: 'primary' };
      } catch (dnsRetryErr) {
        firstErr = dnsRetryErr;
      }
    }

    if (!process.env.VERCEL && env.NODE_ENV === 'development' && process.env.DISABLE_MEMORY_FALLBACK !== 'true') {
      console.warn(
        `[DB] Could not connect to ${sanitizeUriForLog(uri)} (${firstErr.message}). Starting persistent local MongoDB on port ${LOCAL_PERSISTENT_PORT}...`
      );
      try {
        await ensurePersistentLocalMongod();
        return { connection: mongoose.connection, isInMemory: true, mode: 'local-persistent' };
      } catch (localErr) {
        console.warn(
          `[DB] Persistent local MongoDB fallback failed (${localErr.message}). Falling back to temporary MongoMemoryServer...`
        );
        const { MongoMemoryServer } = require('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        const memUri = memoryServer.getUri();
        await mongoose.connect(memUri);
        return { connection: mongoose.connection, isInMemory: true, mode: 'in-memory' };
      }
    }
    throw firstErr;
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB, sanitizeUriForLog };
