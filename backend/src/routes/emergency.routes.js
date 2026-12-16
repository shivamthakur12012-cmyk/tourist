const express = require('express');
const { z } = require('zod');
const EmergencyIncident = require('../models/EmergencyIncident');
const Booking = require('../models/Booking');
const Tourist = require('../models/Tourist');
const {
  ADMIN_ROLES,
  ROLES,
  EMERGENCY_CATEGORIES,
  EMERGENCY_STATUSES,
} = require('../config/constants');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { generateIncidentCode } = require('../utils/generators');
const { logAudit } = require('../utils/audit');
const { createAndDispatchNotification } = require('../utils/notify');

const router = express.Router();

// Trigger SOS (Note: direct 112 calling via tel:112 on frontend remains completely independent of this API)
router.post(
  '/sos',
  authenticate,
  authorize(ROLES.TOURIST, ...ADMIN_ROLES),
  validateBody(
    z.object({
      bookingId: z.string().optional().nullable(),
      category: z.enum(EMERGENCY_CATEGORIES).default('other'),
      description: z.string().max(2000).optional(),
      shareLocationWithPermission: z.boolean().default(false),
      lat: z.number().optional().nullable(),
      lng: z.number().optional().nullable(),
      accuracyMeters: z.number().optional().nullable(),
    })
  ),
  asyncHandler(async (req, res) => {
    const data = req.body;
    let booking = null;
    if (data.bookingId) {
      booking = await Booking.findById(data.bookingId);
      if (booking && req.user.role === ROLES.TOURIST && String(booking.userId) !== String(req.user._id)) {
        throw new AppError('Forbidden', 403);
      }
    }

    const tourist = await Tourist.findOne({ userId: req.user._id });
    const hasLoc =
      data.shareLocationWithPermission === true &&
      typeof data.lat === 'number' &&
      typeof data.lng === 'number';

    const incident = await EmergencyIncident.create({
      incidentCode: generateIncidentCode(),
      userId: req.user._id,
      touristId: tourist?._id || null,
      bookingId: booking?._id || null,
      bookingCode: booking?.bookingCode || '',
      category: data.category,
      description: data.description || 'Emergency SOS triggered by tourist',
      location: hasLoc
        ? {
            lat: data.lat,
            lng: data.lng,
            accuracyMeters: data.accuracyMeters || null,
            googleMapsUrl: `https://maps.google.com/?q=${data.lat},${data.lng}`,
            permissionGranted: true,
            updatedAt: new Date(),
          }
        : { permissionGranted: false },
      locationSharingActive: hasLoc,
      emergencyContactSnapshot: tourist?.emergencyContact || {},
      status: 'sos_triggered',
      actionsTaken: [
        {
          action: 'SOS_TRIGGERED',
          notes: hasLoc
            ? 'SOS created with explicit tourist GPS permission.'
            : 'SOS created without GPS location sharing.',
          actorId: req.user._id,
          actorName: req.user.fullName,
          actorRole: req.user.role,
        },
      ],
    });

    const io = req.app.get('io');
    if (io) {
      io.to('role:emergency_support').to('role:admin').emit('emergency:sos-triggered', incident);
      io.to('role:emergency_support').to('role:admin').emit('emergency:support-notified', {
        incidentId: incident._id,
        incidentCode: incident.incidentCode,
      });
    }

    await logAudit({
      req,
      action: 'EMERGENCY_SOS_TRIGGERED',
      resourceType: 'EmergencyIncident',
      resourceId: incident._id,
      bookingId: booking?._id || null,
      details: { incidentCode: incident.incidentCode, category: data.category, locationShared: hasLoc },
    });

    res.status(201).json({ success: true, incident });
  })
);

// List SOS incidents (strictly tourist own or Emergency Support / Admin)
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.user.role === ROLES.TOURIST) {
      filter.userId = req.user._id;
    } else if (![...ADMIN_ROLES, ROLES.EMERGENCY_SUPPORT].includes(req.user.role)) {
      throw new AppError('Forbidden', 403);
    }
    if (req.query.status) filter.status = req.query.status;

    const incidents = await EmergencyIncident.find(filter)
      .populate('userId', 'fullName email phone callingCode')
      .populate('touristId', 'fullName nationality countryOfResidence emergencyContact')
      .populate('assignedAgentId', 'fullName email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, incidents });
  })
);

// Opt-in live location update for active SOS
router.patch(
  '/:id/location',
  authenticate,
  authorize(ROLES.TOURIST),
  validateBody(
    z.object({
      lat: z.number(),
      lng: z.number(),
      accuracyMeters: z.number().optional(),
      permissionGranted: z.boolean().refine((v) => v === true, {
        message: 'Explicit location permission required',
      }),
    })
  ),
  asyncHandler(async (req, res) => {
    const incident = await EmergencyIncident.findById(req.params.id);
    if (!incident) throw new AppError('Incident not found', 404);
    if (String(incident.userId) !== String(req.user._id)) throw new AppError('Forbidden', 403);

    incident.location = {
      lat: req.body.lat,
      lng: req.body.lng,
      accuracyMeters: req.body.accuracyMeters || null,
      googleMapsUrl: `https://maps.google.com/?q=${req.body.lat},${req.body.lng}`,
      permissionGranted: true,
      updatedAt: new Date(),
    };
    incident.locationSharingActive = true;
    await incident.save();

    const io = req.app.get('io');
    if (io) {
      io.to('role:emergency_support').to('role:admin').emit('emergency:status-updated', incident);
    }

    res.json({ success: true, incident });
  })
);

// Stop sharing location
router.patch(
  '/:id/stop-location',
  authenticate,
  authorize(ROLES.TOURIST, ...ADMIN_ROLES, ROLES.EMERGENCY_SUPPORT),
  asyncHandler(async (req, res) => {
    const incident = await EmergencyIncident.findById(req.params.id);
    if (!incident) throw new AppError('Incident not found', 404);
    if (req.user.role === ROLES.TOURIST && String(incident.userId) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }

    incident.locationSharingActive = false;
    incident.actionsTaken.push({
      action: 'LOCATION_SHARING_STOPPED',
      notes: 'Live location sharing stopped by user/support.',
      actorId: req.user._id,
      actorName: req.user.fullName,
      actorRole: req.user.role,
    });
    await incident.save();

    res.json({ success: true, incident });
  })
);

// Assign emergency agent / Update status / Log actions
router.patch(
  '/:id/status',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.EMERGENCY_SUPPORT),
  validateBody(
    z.object({
      status: z.enum(EMERGENCY_STATUSES),
      action: z.string().optional(),
      notes: z.string().optional(),
      assignedAgentId: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const incident = await EmergencyIncident.findById(req.params.id);
    if (!incident) throw new AppError('Incident not found', 404);

    if (req.body.assignedAgentId) incident.assignedAgentId = req.body.assignedAgentId;
    if (!incident.assignedAgentId) incident.assignedAgentId = req.user._id;

    incident.status = req.body.status;
    if (req.body.status === 'escalated') incident.escalatedAt = new Date();
    if (req.body.status === 'resolved') {
      incident.resolvedAt = new Date();
      incident.locationSharingActive = false;
    }

    incident.actionsTaken.push({
      action: req.body.action || `STATUS_${req.body.status.toUpperCase()}`,
      notes: req.body.notes || `Incident status updated to ${req.body.status}`,
      actorId: req.user._id,
      actorName: req.user.fullName,
      actorRole: req.user.role,
    });
    await incident.save();

    const io = req.app.get('io');
    await createAndDispatchNotification({
      io,
      userId: incident.userId,
      bookingId: incident.bookingId,
      bookingCode: incident.bookingCode,
      title: `Emergency Update (${incident.incidentCode})`,
      message: req.body.notes || `Emergency response status: ${req.body.status.replace('_', ' ')}.`,
      type: 'emergency',
    });

    if (io) {
      io.to(`user:${incident.userId}`)
        .to('role:emergency_support')
        .to('role:admin')
        .emit('emergency:status-updated', incident);
    }

    res.json({ success: true, incident });
  })
);

module.exports = router;
