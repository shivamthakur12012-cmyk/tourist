const mongoose = require('mongoose');
const { createApp } = require('../src/app');
const { connectDB } = require('../src/config/db');
const Service = require('../src/models/Service');
const Hotel = require('../src/models/Hotel');
const Airport = require('../src/models/Airport');
const { seedDatabase } = require('../src/seeds/seedData');

const app = createApp();

let dbReadyPromise = null;

async function ensureReady() {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  if (!dbReadyPromise) {
    dbReadyPromise = (async () => {
      await connectDB();
      const [serviceCount, airportCount, airportHotelCount, legacyHotelCount, distinctHotelPhotos] =
        await Promise.all([
          Service.countDocuments(),
          Airport.countDocuments(),
          Hotel.countDocuments({ airportCode: { $ne: '' }, distanceFromAirportKm: { $ne: null } }),
          Hotel.countDocuments({ airportCode: { $in: ['', null] } }),
          Hotel.distinct('photos'),
        ]);
      if (
        serviceCount === 0 ||
        airportCount !== 9 ||
        airportHotelCount < 90 ||
        legacyHotelCount > 0 ||
        distinctHotelPhotos.length < 90
      ) {
        await seedDatabase({ silent: true });
      }
    })().catch((err) => {
      dbReadyPromise = null;
      throw err;
    });
  }
  return dbReadyPromise;
}

module.exports = async (req, res) => {
  try {
    await ensureReady();
    return app(req, res);
  } catch (err) {
    console.error('Serverless initialization error:', err.message);
    return res.status(503).json({
      success: false,
      message:
        'Database connection failed. Verify MONGODB_URI and MongoDB Atlas Network Access (0.0.0.0/0 for Vercel).',
    });
  }
};
