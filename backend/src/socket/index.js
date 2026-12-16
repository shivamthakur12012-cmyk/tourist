const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Guide = require('../models/Guide');
const Driver = require('../models/Driver');
const Complaint = require('../models/Complaint');
const env = require('../config/env');
const { ADMIN_ROLES, ROLES } = require('../config/constants');

function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers.authorization || '').replace('Bearer ', '');
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, env.JWT_SECRET);
      const user = await User.findById(decoded.sub);
      if (!user || !user.isActive) return next(new Error('Unauthorized'));

      socket.user = user;
      next();
    } catch (_err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    socket.join(`user:${String(user._id)}`);
    socket.join(`role:${user.role}`);
    if (ADMIN_ROLES.includes(user.role)) {
      socket.join('role:admin');
    }

    // Join booking room ONLY if authorized participant
    socket.on('join:booking', async (bookingId) => {
      try {
        if (!bookingId) return;
        const booking = await Booking.findById(bookingId);
        if (!booking) return;

        let allowed = [...ADMIN_ROLES, ROLES.OPERATIONS, ROLES.CUSTOMER_SUPPORT, ROLES.EMERGENCY_SUPPORT].includes(
          user.role
        );
        if (!allowed && user.role === ROLES.TOURIST && String(booking.userId) === String(user._id)) {
          allowed = true;
        }
        if (!allowed && user.role === ROLES.GUIDE) {
          const g = await Guide.findOne({ userId: user._id });
          if (g && booking.guideId && String(booking.guideId) === String(g._id)) allowed = true;
        }
        if (!allowed && user.role === ROLES.DRIVER) {
          const d = await Driver.findOne({ userId: user._id });
          if (d && booking.driverId && String(booking.driverId) === String(d._id)) allowed = true;
        }

        if (allowed) {
          socket.join(`booking:${String(booking._id)}`);
        }
      } catch (_e) {
        // Ignore invalid room join
      }
    });

    socket.on('join:complaint', async (complaintId) => {
      try {
        if (!complaintId) return;
        const complaint = await Complaint.findById(complaintId);
        if (!complaint) return;

        const allowed =
          [...ADMIN_ROLES, ROLES.CUSTOMER_SUPPORT, ROLES.EMERGENCY_SUPPORT].includes(user.role) ||
          String(complaint.userId) === String(user._id);

        if (allowed) {
          socket.join(`complaint:${String(complaint._id)}`);
        }
      } catch (_e) {
        // Ignore
      }
    });
  });

  return io;
}

module.exports = { initSocket };
