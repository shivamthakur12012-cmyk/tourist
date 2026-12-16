const express = require('express');
const { z } = require('zod');
const Complaint = require('../models/Complaint');
const ComplaintMessage = require('../models/ComplaintMessage');
const EmergencyIncident = require('../models/EmergencyIncident');
const Booking = require('../models/Booking');
const Tourist = require('../models/Tourist');
const {
  ADMIN_ROLES,
  ROLES,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} = require('../config/constants');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { generateComplaintCode, generateIncidentCode } = require('../utils/generators');
const { createAndDispatchNotification } = require('../utils/notify');
const { logAudit } = require('../utils/audit');

const router = express.Router();

const createComplaintSchema = z.object({
  bookingId: z.string().optional().nullable(),
  category: z.enum(COMPLAINT_CATEGORIES),
  subject: z.string().min(3).max(200),
  description: z.string().min(5).max(4000),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
  evidence: z.array(z.string()).optional(),
  sharedLocation: z
    .object({
      lat: z.number(),
      lng: z.number(),
      sharedWithPermission: z.boolean(),
    })
    .optional(),
});

router.post(
  '/',
  authenticate,
  authorize(ROLES.TOURIST, ...ADMIN_ROLES),
  validateBody(createComplaintSchema),
  asyncHandler(async (req, res) => {
    const data = req.body;
    let booking = null;
    if (data.bookingId) {
      booking = await Booking.findById(data.bookingId);
      if (!booking) throw new AppError('Referenced booking not found', 404);
      if (req.user.role === ROLES.TOURIST && String(booking.userId) !== String(req.user._id)) {
        throw new AppError('Cannot attach another tourist booking', 403);
      }
    }

    const tourist = await Tourist.findOne({ userId: req.user._id });
    const isCriticalSafety =
      data.priority === 'critical' ||
      data.category === 'harassment_safety' ||
      data.category === 'medical';

    const priority = isCriticalSafety ? 'critical' : data.priority || 'medium';

    const complaint = await Complaint.create({
      complaintCode: generateComplaintCode(),
      userId: req.user._id,
      touristId: tourist?._id || null,
      bookingId: booking?._id || null,
      bookingCode: booking?.bookingCode || '',
      category: data.category,
      subject: data.subject,
      description: data.description,
      evidence: data.evidence || [],
      sharedLocation: data.sharedLocation?.sharedWithPermission
        ? data.sharedLocation
        : { lat: null, lng: null, sharedWithPermission: false },
      priority,
      status: isCriticalSafety ? 'escalated' : 'submitted',
      escalatedToEmergency: isCriticalSafety,
      timeline: [
        {
          status: isCriticalSafety ? 'escalated' : 'submitted',
          note: isCriticalSafety
            ? 'Critical safety complaint auto-escalated to Emergency Support immediately.'
            : 'Complaint submitted by tourist.',
          actorId: req.user._id,
          actorRole: req.user.role,
        },
      ],
    });

    let emergencyIncident = null;
    const io = req.app.get('io');

    // Critical safety complaints bypass normal queue and trigger immediate EmergencyIncident
    if (isCriticalSafety) {
      const hasLoc = Boolean(data.sharedLocation?.sharedWithPermission);
      emergencyIncident = await EmergencyIncident.create({
        incidentCode: generateIncidentCode(),
        userId: req.user._id,
        touristId: tourist?._id || null,
        bookingId: booking?._id || null,
        bookingCode: booking?.bookingCode || '',
        category: data.category === 'medical' ? 'medical_ambulance' : 'harassment_safety',
        description: `[Escalated from Complaint ${complaint.complaintCode}] ${data.subject}: ${data.description}`,
        location: hasLoc
          ? {
              lat: data.sharedLocation.lat,
              lng: data.sharedLocation.lng,
              googleMapsUrl: `https://maps.google.com/?q=${data.sharedLocation.lat},${data.sharedLocation.lng}`,
              permissionGranted: true,
              updatedAt: new Date(),
            }
          : { permissionGranted: false },
        locationSharingActive: hasLoc,
        emergencyContactSnapshot: tourist?.emergencyContact || {},
        status: 'support_notified',
        actionsTaken: [
          {
            action: 'AUTO_ESCALATED_FROM_COMPLAINT',
            notes: `Critical complaint ${complaint.complaintCode} triggered immediate emergency escalation.`,
            actorId: req.user._id,
            actorName: req.user.fullName,
            actorRole: req.user.role,
          },
        ],
      });
      complaint.emergencyIncidentId = emergencyIncident._id;
      await complaint.save();

      if (io) {
        io.to('role:emergency_support').to('role:admin').emit('emergency:sos-triggered', emergencyIncident);
      }
    }

    if (io) {
      io.to('role:customer_support').to('role:admin').emit('complaint:created', complaint);
    }

    await logAudit({
      req,
      action: 'COMPLAINT_CREATED',
      resourceType: 'Complaint',
      resourceId: complaint._id,
      bookingId: booking?._id || null,
      details: { complaintCode: complaint.complaintCode, priority, escalated: isCriticalSafety },
    });

    res.status(201).json({ success: true, complaint, emergencyIncident });
  })
);

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.user.role === ROLES.TOURIST) {
      filter.userId = req.user._id;
    } else if (
      ![...ADMIN_ROLES, ROLES.CUSTOMER_SUPPORT, ROLES.EMERGENCY_SUPPORT].includes(req.user.role)
    ) {
      throw new AppError('Forbidden', 403);
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;

    const complaints = await Complaint.find(filter)
      .populate('userId', 'fullName email phone callingCode')
      .populate('assignedAgentId', 'fullName email role')
      .sort({ createdAt: -1 });
    res.json({ success: true, complaints });
  })
);

router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const complaint = await Complaint.findById(req.params.id)
      .populate('userId', 'fullName email phone callingCode')
      .populate('assignedAgentId', 'fullName email role');
    if (!complaint) throw new AppError('Complaint not found', 404);

    const isStaff = [...ADMIN_ROLES, ROLES.CUSTOMER_SUPPORT, ROLES.EMERGENCY_SUPPORT].includes(
      req.user.role
    );
    if (!isStaff && String(complaint.userId._id) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }

    const messages = await ComplaintMessage.find({ complaintId: complaint._id }).sort({ createdAt: 1 });
    res.json({ success: true, complaint, messages });
  })
);

router.patch(
  '/:id/assign',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.CUSTOMER_SUPPORT),
  validateBody(z.object({ agentId: z.string() })),
  asyncHandler(async (req, res) => {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) throw new AppError('Complaint not found', 404);

    complaint.assignedAgentId = req.body.agentId;
    if (['submitted', 'received'].includes(complaint.status)) {
      complaint.status = 'assigned';
    }
    complaint.timeline.push({
      status: complaint.status,
      note: 'Support agent assigned',
      actorId: req.user._id,
      actorRole: req.user.role,
    });
    await complaint.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`complaint:${complaint._id}`).emit('complaint:assigned', complaint);
    }

    res.json({ success: true, complaint });
  })
);

router.patch(
  '/:id/status',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.CUSTOMER_SUPPORT, ROLES.EMERGENCY_SUPPORT),
  validateBody(
    z.object({
      status: z.enum(COMPLAINT_STATUSES),
      resolutionNotes: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) throw new AppError('Complaint not found', 404);

    complaint.status = req.body.status;
    if (req.body.resolutionNotes !== undefined) complaint.resolutionNotes = req.body.resolutionNotes;
    complaint.timeline.push({
      status: req.body.status,
      note: req.body.resolutionNotes || `Status updated to ${req.body.status}`,
      actorId: req.user._id,
      actorRole: req.user.role,
    });
    await complaint.save();

    const io = req.app.get('io');
    await createAndDispatchNotification({
      io,
      userId: complaint.userId,
      bookingId: complaint.bookingId,
      bookingCode: complaint.bookingCode,
      title: `Complaint ${complaint.complaintCode} Updated`,
      message: `Your complaint status is now ${req.body.status}.`,
      type: 'complaint',
    });
    if (io) {
      io.to(`complaint:${complaint._id}`).emit('complaint:status-updated', complaint);
    }

    res.json({ success: true, complaint });
  })
);

router.post(
  '/:id/messages',
  authenticate,
  validateBody(
    z.object({
      message: z.string().min(1).max(3000),
      attachments: z.array(z.string()).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) throw new AppError('Complaint not found', 404);

    const isStaff = [...ADMIN_ROLES, ROLES.CUSTOMER_SUPPORT, ROLES.EMERGENCY_SUPPORT].includes(
      req.user.role
    );
    if (!isStaff && String(complaint.userId) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }

    const msg = await ComplaintMessage.create({
      complaintId: complaint._id,
      senderId: req.user._id,
      senderName: req.user.fullName,
      senderRole: req.user.role,
      message: req.body.message,
      attachments: req.body.attachments || [],
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`complaint:${complaint._id}`).emit('complaint:message', msg);
    }

    res.status(201).json({ success: true, message: msg });
  })
);

module.exports = router;
