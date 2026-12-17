const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const env = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const servicesRoutes = require('./routes/services.routes');
const catalogRoutes = require('./routes/catalog.routes');
const bookingsRoutes = require('./routes/bookings.routes');
const paymentsRoutes = require('./routes/payments.routes');
const serviceDeliveryRoutes = require('./routes/serviceDelivery.routes');
const tripsRoutes = require('./routes/trips.routes');
const complaintsRoutes = require('./routes/complaints.routes');
const emergencyRoutes = require('./routes/emergency.routes');
const adminRoutes = require('./routes/admin.routes');
const uploadsRoutes = require('./routes/uploads.routes');

function buildCorsOriginChecker() {
  const configured = String(env.CLIENT_URL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (origin, callback) => {
    if (!origin) return callback(null, true);
    if (configured.includes(origin)) return callback(null, true);
    // Allow Vercel preview deployments if wildcard configured or matching frontend origin
    if (configured.some((c) => c === '*' || (c.endsWith('.vercel.app') && origin.endsWith('.vercel.app')))) {
      return callback(null, true);
    }
    return callback(new Error(`CORS origin not allowed: ${origin}`));
  };
}

function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: buildCorsOriginChecker(),
      credentials: true,
    })
  );
  app.use(cookieParser());

  // Stripe webhook requires raw body; skip json parser on that path
  app.use((req, res, next) => {
    if (req.originalUrl === '/api/payments/webhook/stripe') {
      return next();
    }
    return express.json({ limit: '2mb' })(req, res, next);
  });
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(mongoSanitize());
  app.use('/api', apiLimiter);

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'IndiaCompanion API',
      health: '/api/health',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'IndiaCompanion API',
      status: 'healthy',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/services', servicesRoutes);
  app.use('/api/catalog', catalogRoutes);
  app.use('/api/bookings', bookingsRoutes);
  app.use('/api/payments', paymentsRoutes);
  app.use('/api/service-delivery', serviceDeliveryRoutes);
  app.use('/api/trips', tripsRoutes);
  app.use('/api/complaints', complaintsRoutes);
  app.use('/api/emergency', emergencyRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/uploads', uploadsRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
