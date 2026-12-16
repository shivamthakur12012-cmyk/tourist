const express = require('express');
const { z } = require('zod');
const Itinerary = require('../models/Itinerary');
const Trip = require('../models/Trip');
const DriverLocation = require('../models/DriverLocation');
const Booking = require('../models/Booking');
const Driver = require('../models/Driver');
const Guide = require('../models/Guide');
const Vehicle = require('../models/Vehicle');
const { ADMIN_ROLES, ROLES, TRIP_STATUSES } = require('../config/constants');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { haversineKm, estimateEtaMinutes } = require('../utils/geo');
const { createAndDispatchNotification } = require('../utils/notify');

const router = express.Router();

// Get Itinerary for a Booking
router.get(
  '/itinerary/:bookingId',
  authenticate,
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) throw new AppError('Booking not found', 404);
    if (req.user.role === ROLES.TOURIST && String(booking.userId) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }
    const itinerary = await Itinerary.findOne({ bookingId: booking._id });
    res.json({ success: true, itinerary });
  })
);

// Admin Create/Update Itinerary
router.put(
  '/itinerary/:bookingId',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) throw new AppError('Booking not found', 404);

    const itinerary = await Itinerary.findOneAndUpdate(
      { bookingId: booking._id },
      {
        bookingId: booking._id,
        bookingCode: booking.bookingCode,
        days: req.body.days || [],
        lastUpdatedBy: req.user._id,
      },
      { upsert: true, new: true }
    );

    const io = req.app.get('io');
    await createAndDispatchNotification({
      io,
      userId: booking.userId,
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      title: 'Daily Itinerary Updated',
      message: `Your day-wise itinerary for ${booking.bookingCode} has been updated.`,
      type: 'trip',
    });
    if (io) {
      io.to(`booking:${booking._id}`).emit('itinerary:updated', itinerary);
    }

    res.json({ success: true, itinerary });
  })
);

// Guide or Admin confirms a destination visit (never auto-confirmed solely by GPS)
router.patch(
  '/itinerary/:bookingId/stops/:stopId/confirm',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.GUIDE, ROLES.OPERATIONS),
  validateBody(
    z.object({
      status: z.enum(['upcoming', 'in_progress', 'visited', 'skipped', 'cancelled']),
      notes: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) throw new AppError('Booking not found', 404);

    if (req.user.role === ROLES.GUIDE) {
      const guide = await Guide.findOne({ userId: req.user._id });
      if (!guide || String(booking.guideId) !== String(guide._id)) {
        throw new AppError('Only the assigned guide can confirm visits for this booking.', 403);
      }
    }

    const itinerary = await Itinerary.findOne({ bookingId: booking._id });
    if (!itinerary) throw new AppError('Itinerary not found', 404);

    let updatedStop = null;
    for (const day of itinerary.days) {
      const stop = day.stops.id(req.params.stopId);
      if (stop) {
        stop.status = req.body.status;
        if (req.body.status === 'visited') {
          stop.visitedAt = new Date();
        }
        stop.confirmedBy = req.user._id;
        stop.confirmedByName = req.user.fullName;
        stop.confirmedByRole = req.user.role;
        if (req.body.notes !== undefined) stop.notes = req.body.notes;
        updatedStop = stop;
        break;
      }
    }
    if (!updatedStop) throw new AppError('Itinerary stop not found', 404);

    await itinerary.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`booking:${booking._id}`).emit('destination:visited', {
        bookingId: booking._id,
        stop: updatedStop,
      });
    }

    res.json({ success: true, stop: updatedStop, itinerary });
  })
);

// List Trips (role-scoped)
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.user.role === ROLES.TOURIST) {
      const bookings = await Booking.find({ userId: req.user._id }).select('_id');
      filter.bookingId = { $in: bookings.map((b) => b._id) };
    } else if (req.user.role === ROLES.DRIVER) {
      const driver = await Driver.findOne({ userId: req.user._id });
      if (!driver) return res.json({ success: true, trips: [] });
      filter.driverId = driver._id;
    } else if (req.user.role === ROLES.GUIDE) {
      const guide = await Guide.findOne({ userId: req.user._id });
      if (!guide) return res.json({ success: true, trips: [] });
      const bookings = await Booking.find({ guideId: guide._id }).select('_id');
      filter.bookingId = { $in: bookings.map((b) => b._id) };
    } else if (![...ADMIN_ROLES, ROLES.OPERATIONS, ROLES.EMERGENCY_SUPPORT].includes(req.user.role)) {
      throw new AppError('Forbidden', 403);
    }

    if (req.query.bookingId) filter.bookingId = req.query.bookingId;
    if (req.query.status) filter.status = req.query.status;

    const trips = await Trip.find(filter)
      .populate('driverId', 'name phone callingCode profilePhoto rating')
      .populate('vehicleId', 'name category registrationNumber capacity hasAC')
      .populate('bookingId', 'bookingCode userId bookingStatus')
      .sort({ scheduledAt: 1 });

    res.json({ success: true, trips });
  })
);

// Create / Schedule Trip (Admin / Operations)
router.post(
  '/',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  validateBody(
    z.object({
      bookingId: z.string(),
      driverId: z.string(),
      vehicleId: z.string(),
      tripType: z.enum(['arrival_pickup', 'hotel_transfer', 'sightseeing', 'departure_drop']),
      pickupLocation: z.object({
        name: z.string(),
        address: z.string().optional(),
        lat: z.number(),
        lng: z.number(),
      }),
      dropLocation: z.object({
        name: z.string(),
        address: z.string().optional(),
        lat: z.number(),
        lng: z.number(),
      }),
      scheduledAt: z.string(),
      notes: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.body.bookingId);
    if (!booking) throw new AppError('Booking not found', 404);

    const driver = await Driver.findById(req.body.driverId);
    if (!driver || driver.licenseVerificationStatus !== 'verified') {
      throw new AppError('Verified driver required', 400);
    }
    const vehicle = await Vehicle.findById(req.body.vehicleId);
    if (!vehicle || !vehicle.insuranceVerified) {
      throw new AppError('Verified vehicle required', 400);
    }

    const distKm = haversineKm(
      req.body.pickupLocation.lat,
      req.body.pickupLocation.lng,
      req.body.dropLocation.lat,
      req.body.dropLocation.lng
    );

    const trip = await Trip.create({
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      driverId: driver._id,
      vehicleId: vehicle._id,
      tripType: req.body.tripType,
      pickupLocation: req.body.pickupLocation,
      dropLocation: req.body.dropLocation,
      scheduledAt: new Date(req.body.scheduledAt),
      distanceRemainingKm: distKm,
      etaMinutes: estimateEtaMinutes(distKm),
      notes: req.body.notes || '',
    });

    if (driver.userId) {
      await createAndDispatchNotification({
        io: req.app.get('io'),
        userId: driver.userId,
        bookingId: booking._id,
        bookingCode: booking.bookingCode,
        title: 'New Trip Scheduled',
        message: `${req.body.tripType.replace('_', ' ')} from ${req.body.pickupLocation.name} to ${req.body.dropLocation.name}.`,
        type: 'trip',
        link: '/driver',
      });
    }

    res.status(201).json({ success: true, trip });
  })
);

// Driver Starts Trip
router.patch(
  '/:id/start',
  authenticate,
  authorize(ROLES.DRIVER, ...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const trip = await Trip.findById(req.params.id);
    if (!trip) throw new AppError('Trip not found', 404);

    if (req.user.role === ROLES.DRIVER) {
      const driver = await Driver.findOne({ userId: req.user._id });
      if (!driver || String(trip.driverId) !== String(driver._id)) {
        throw new AppError('Cannot start a trip not assigned to you', 403);
      }
    }

    trip.status = 'in_progress';
    trip.startedAt = new Date();
    trip.locationSharingActive = Boolean(req.body.locationSharingActive);
    await trip.save();

    await Driver.findByIdAndUpdate(trip.driverId, { currentTripId: trip._id });

    const booking = await Booking.findById(trip.bookingId);
    const io = req.app.get('io');
    if (booking) {
      await createAndDispatchNotification({
        io,
        userId: booking.userId,
        bookingId: booking._id,
        bookingCode: booking.bookingCode,
        title: 'Trip Started',
        message: `Your driver has started the ${trip.tripType.replace('_', ' ')} for ${booking.bookingCode}.`,
        type: 'trip',
      });
    }
    if (io) {
      io.to(`booking:${trip.bookingId}`).to('role:admin').emit('trip:started', trip);
    }

    res.json({ success: true, trip });
  })
);

// Driver GPS Location Update (only stored while trip is active & sharing enabled)
router.patch(
  '/:id/location',
  authenticate,
  authorize(ROLES.DRIVER, ...ADMIN_ROLES),
  validateBody(
    z.object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      heading: z.number().optional().default(0),
      speedKmh: z.number().optional().default(0),
      accuracyMeters: z.number().optional().default(10),
    })
  ),
  asyncHandler(async (req, res) => {
    const trip = await Trip.findById(req.params.id);
    if (!trip) throw new AppError('Trip not found', 404);
    if (['completed', 'cancelled'].includes(trip.status)) {
      throw new AppError('Tracking is stopped after trip completion.', 400);
    }

    if (req.user.role === ROLES.DRIVER) {
      const driver = await Driver.findOne({ userId: req.user._id });
      if (!driver || String(trip.driverId) !== String(driver._id)) {
        throw new AppError('Forbidden', 403);
      }
    }

    const { lat, lng, heading, speedKmh, accuracyMeters } = req.body;
    const distanceRemainingKm = haversineKm(
      lat,
      lng,
      trip.dropLocation.lat,
      trip.dropLocation.lng
    );
    const etaMinutes = estimateEtaMinutes(distanceRemainingKm, speedKmh);

    trip.locationSharingActive = true;
    trip.currentLocation = {
      lat,
      lng,
      heading,
      speedKmh,
      accuracyMeters,
      updatedAt: new Date(),
    };
    trip.distanceRemainingKm = distanceRemainingKm;
    trip.etaMinutes = etaMinutes;
    await trip.save();

    await DriverLocation.create({
      tripId: trip._id,
      driverId: trip.driverId,
      bookingId: trip.bookingId,
      lat,
      lng,
      heading,
      speedKmh,
      accuracyMeters,
    });

    // Check geofence proximity against upcoming itinerary stops (signal only, never auto-marks visited!)
    const itinerary = await Itinerary.findOne({ bookingId: trip.bookingId });
    let nearbyStopSignal = null;
    if (itinerary) {
      for (const day of itinerary.days) {
        for (const stop of day.stops) {
          if (stop.status === 'upcoming' && stop.coordinates) {
            const dist = haversineKm(lat, lng, stop.coordinates.lat, stop.coordinates.lng);
            if (dist !== null && dist <= 0.25 && !stop.geofenceArrivedAt) {
              stop.geofenceArrivedAt = new Date();
              nearbyStopSignal = { stopId: stop._id, name: stop.name, distanceKm: dist };
            }
          }
        }
      }
      if (nearbyStopSignal) await itinerary.save();
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`booking:${trip.bookingId}`).to('role:admin').emit('driver:location-update', {
        tripId: trip._id,
        bookingId: trip.bookingId,
        currentLocation: trip.currentLocation,
        distanceRemainingKm,
        etaMinutes,
        nearbyStopSignal,
      });
    }

    res.json({ success: true, trip, nearbyStopSignal });
  })
);

// Update trip status (en_route_pickup, arrived_pickup, etc.) or Complete trip (stops tracking)
router.patch(
  '/:id/status',
  authenticate,
  authorize(ROLES.DRIVER, ...ADMIN_ROLES, ROLES.OPERATIONS),
  validateBody(z.object({ status: z.enum(TRIP_STATUSES), isDelayed: z.boolean().optional() })),
  asyncHandler(async (req, res) => {
    const trip = await Trip.findById(req.params.id);
    if (!trip) throw new AppError('Trip not found', 404);

    if (req.user.role === ROLES.DRIVER) {
      const driver = await Driver.findOne({ userId: req.user._id });
      if (!driver || String(trip.driverId) !== String(driver._id)) {
        throw new AppError('Forbidden', 403);
      }
    }

    trip.status = req.body.status;
    if (req.body.isDelayed !== undefined) trip.isDelayed = req.body.isDelayed;

    if (req.body.status === 'completed' || req.body.status === 'cancelled') {
      trip.completedAt = new Date();
      trip.locationSharingActive = false; // Stop tracking after trip completion
      await Driver.findByIdAndUpdate(trip.driverId, {
        currentTripId: null,
        ...(req.body.status === 'completed' ? { $inc: { completedTripsCount: 1 } } : {}),
      });
    }
    await trip.save();

    const io = req.app.get('io');
    if (io) {
      const eventName =
        req.body.status === 'completed' ? 'trip:completed' : 'trip:status-updated';
      io.to(`booking:${trip.bookingId}`).to('role:admin').emit(eventName, trip);
    }

    res.json({ success: true, trip });
  })
);

router.get(
  '/:id/history',
  authenticate,
  asyncHandler(async (req, res) => {
    const trip = await Trip.findById(req.params.id);
    if (!trip) throw new AppError('Trip not found', 404);
    const points = await DriverLocation.find({ tripId: trip._id })
      .sort({ recordedAt: 1 })
      .limit(500);
    res.json({ success: true, points });
  })
);

module.exports = router;
