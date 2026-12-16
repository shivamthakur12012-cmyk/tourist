const express = require('express');
const { z } = require('zod');
const BookingService = require('../models/BookingService');
const BookingAddon = require('../models/BookingAddon');
const ServiceTask = require('../models/ServiceTask');
const Booking = require('../models/Booking');
const { ADMIN_ROLES, ROLES, DELIVERY_STATUSES } = require('../config/constants');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { logAudit } = require('../utils/audit');
const { createAndDispatchNotification } = require('../utils/notify');

const router = express.Router();

// Service Delivery Dashboard list with filters
router.get(
  '/',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS, ROLES.GUIDE, ROLES.DRIVER, ROLES.HOTEL_PARTNER),
  asyncHandler(async (req, res) => {
    const { serviceCode, deliveryStatus, bookingCode, employeeId, page = 1, limit = 30 } = req.query;
    const filter = {};

    if (![...ADMIN_ROLES, ROLES.OPERATIONS].includes(req.user.role)) {
      filter.assignedEmployeeId = req.user._id;
    } else if (employeeId) {
      filter.assignedEmployeeId = employeeId;
    }

    if (serviceCode) filter.serviceCode = serviceCode;
    if (deliveryStatus) filter.deliveryStatus = deliveryStatus;
    if (bookingCode) filter.bookingCode = new RegExp(bookingCode.trim(), 'i');

    const skip = (Number(page) - 1) * Number(limit);
    const [records, total] = await Promise.all([
      BookingService.find(filter)
        .populate({
          path: 'bookingId',
          select: 'bookingCode userId touristId bookingStatus paymentStatus travelStartDate travelEndDate pricing',
          populate: { path: 'touristId', select: 'fullName nationality countryOfResidence' },
        })
        .populate('assignedEmployeeId', 'fullName role email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      BookingService.countDocuments(filter),
    ]);

    const bookingIds = records.map((r) => r.bookingId?._id).filter(Boolean);
    const addons = await BookingAddon.find({ bookingId: { $in: bookingIds } }).populate(
      'assignedTo',
      'fullName role'
    );

    res.json({ success: true, records, addons, total });
  })
);

// Service Delivery & Revenue Analytics
router.get(
  '/analytics',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  asyncHandler(async (_req, res) => {
    const [
      totalServices,
      deliveredServices,
      inProgressServices,
      pendingServices,
      notDeliveredServices,
      cancelledServices,
      revenueByService,
      revenueByAddon,
    ] = await Promise.all([
      BookingService.countDocuments(),
      BookingService.countDocuments({ deliveryStatus: 'delivered' }),
      BookingService.countDocuments({ deliveryStatus: 'in_progress' }),
      BookingService.countDocuments({ deliveryStatus: { $in: ['not_scheduled', 'scheduled', 'assigned'] } }),
      BookingService.countDocuments({ deliveryStatus: 'not_delivered' }),
      BookingService.countDocuments({ deliveryStatus: 'cancelled' }),
      BookingService.aggregate([
        { $match: { paymentStatus: 'paid' } },
        {
          $group: {
            _id: '$serviceCode',
            serviceName: { $first: '$serviceNameSnapshot' },
            bookingsCount: { $sum: 1 },
            revenue: { $sum: '$priceSnapshot' },
          },
        },
      ]),
      BookingAddon.aggregate([
        { $match: { paymentStatus: 'paid' } },
        {
          $group: {
            _id: '$addonNameSnapshot',
            category: { $first: '$categorySnapshot' },
            totalQuantity: { $sum: '$quantity' },
            revenue: { $sum: '$finalAmount' },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        totalServices,
        deliveredServices,
        inProgressServices,
        pendingServices,
        notDeliveredServices,
        cancelledServices,
      },
      revenueByService,
      revenueByAddon,
    });
  })
);

// Assign employee/provider to a BookingService
router.patch(
  '/:id/assign',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  validateBody(
    z.object({
      assignedEmployeeId: z.string(),
      scheduledAt: z.string().optional(),
      notes: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const record = await BookingService.findById(req.params.id);
    if (!record) throw new AppError('BookingService record not found', 404);

    record.assignedEmployeeId = req.body.assignedEmployeeId;
    if (req.body.scheduledAt) record.scheduledAt = new Date(req.body.scheduledAt);
    if (record.deliveryStatus === 'not_scheduled' || record.deliveryStatus === 'scheduled') {
      record.deliveryStatus = 'assigned';
    }
    record.statusHistory.push({
      status: record.deliveryStatus,
      notes: req.body.notes || 'Assigned responsible staff member',
      updatedBy: req.user._id,
      updatedByRole: req.user.role,
    });
    await record.save();

    const booking = await Booking.findById(record.bookingId);
    const io = req.app.get('io');
    if (booking) {
      await createAndDispatchNotification({
        io,
        userId: booking.userId,
        bookingId: booking._id,
        bookingCode: booking.bookingCode,
        title: 'Service Coordinator Assigned',
        message: `A specialist has been assigned to deliver ${record.serviceNameSnapshot}.`,
        type: 'delivery',
      });
    }
    await createAndDispatchNotification({
      io,
      userId: req.body.assignedEmployeeId,
      bookingId: record.bookingId,
      bookingCode: record.bookingCode,
      title: 'New Service Delivery Assignment',
      message: `You were assigned service ${record.serviceNameSnapshot} for ${record.bookingCode}.`,
      type: 'assignment',
    });

    if (io) {
      io.to(`booking:${record.bookingId}`).emit('service:assigned', {
        bookingServiceId: record._id,
        deliveryStatus: record.deliveryStatus,
      });
    }

    res.json({ success: true, record });
  })
);

// Update BookingService delivery status (strictly employee accountability)
router.patch(
  '/:id/status',
  authenticate,
  validateBody(
    z.object({
      deliveryStatus: z.enum(DELIVERY_STATUSES),
      notes: z.string().optional(),
      evidence: z.array(z.string()).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const record = await BookingService.findById(req.params.id);
    if (!record) throw new AppError('BookingService record not found', 404);

    const isAdminOrOps = [...ADMIN_ROLES, ROLES.OPERATIONS].includes(req.user.role);
    const isAssigned =
      record.assignedEmployeeId && String(record.assignedEmployeeId) === String(req.user._id);

    if (!isAdminOrOps && !isAssigned) {
      throw new AppError('Only the assigned employee or admin can update this delivery status.', 403);
    }

    record.deliveryStatus = req.body.deliveryStatus;
    if (req.body.notes) record.deliveryNotes = req.body.notes;
    if (req.body.evidence?.length) {
      record.evidence.push(...req.body.evidence);
    }
    if (req.body.deliveryStatus === 'delivered') {
      record.completedAt = new Date();
    }
    record.statusHistory.push({
      status: req.body.deliveryStatus,
      notes: req.body.notes || '',
      evidence: req.body.evidence || [],
      updatedBy: req.user._id,
      updatedByRole: req.user.role,
    });
    await record.save();

    const booking = await Booking.findById(record.bookingId);
    const io = req.app.get('io');
    if (booking) {
      await createAndDispatchNotification({
        io,
        userId: booking.userId,
        bookingId: booking._id,
        bookingCode: booking.bookingCode,
        title: `Service Status: ${req.body.deliveryStatus.replace('_', ' ')}`,
        message: `${record.serviceNameSnapshot} for ${booking.bookingCode} is now ${req.body.deliveryStatus.replace('_', ' ')}.`,
        type: 'delivery',
      });
    }
    if (io) {
      io.to(`booking:${record.bookingId}`).emit('service:status-updated', {
        bookingServiceId: record._id,
        deliveryStatus: record.deliveryStatus,
      });
    }

    await logAudit({
      req,
      action: 'SERVICE_DELIVERY_UPDATED',
      resourceType: 'BookingService',
      resourceId: record._id,
      bookingId: record.bookingId,
      details: { deliveryStatus: req.body.deliveryStatus, notes: req.body.notes },
    });

    res.json({ success: true, record });
  })
);

// Update checklist item on BookingService
router.patch(
  '/:id/checklist',
  authenticate,
  validateBody(
    z.object({
      key: z.string(),
      status: z.enum(['pending', 'in_progress', 'completed', 'not_applicable']),
      notes: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const record = await BookingService.findById(req.params.id);
    if (!record) throw new AppError('BookingService record not found', 404);

    const isAdminOrOps = [...ADMIN_ROLES, ROLES.OPERATIONS, ROLES.GUIDE, ROLES.DRIVER].includes(
      req.user.role
    );
    const isAssigned =
      record.assignedEmployeeId && String(record.assignedEmployeeId) === String(req.user._id);
    if (!isAdminOrOps && !isAssigned) {
      throw new AppError('Forbidden', 403);
    }

    const item = record.checklistItems.find((c) => c.key === req.body.key);
    if (!item) throw new AppError('Checklist item not found', 404);

    item.status = req.body.status;
    item.updatedBy = req.user._id;
    if (req.body.notes !== undefined) item.notes = req.body.notes;
    if (req.body.status === 'completed') item.completedAt = new Date();

    await record.save();
    res.json({ success: true, record });
  })
);

// Update Add-on fulfillment status
router.patch(
  '/addons/:addonRecordId/status',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS, ROLES.GUIDE, ROLES.DRIVER, ROLES.HOTEL_PARTNER),
  validateBody(
    z.object({
      fulfillmentStatus: z.enum(DELIVERY_STATUSES),
      assignedTo: z.string().optional(),
      notes: z.string().optional(),
      evidence: z.array(z.string()).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const addonRecord = await BookingAddon.findById(req.params.addonRecordId);
    if (!addonRecord) throw new AppError('BookingAddon record not found', 404);

    addonRecord.fulfillmentStatus = req.body.fulfillmentStatus;
    if (req.body.assignedTo) addonRecord.assignedTo = req.body.assignedTo;
    if (req.body.notes) addonRecord.notes = req.body.notes;
    if (req.body.evidence?.length) addonRecord.evidence.push(...req.body.evidence);
    if (req.body.fulfillmentStatus === 'delivered') addonRecord.completedAt = new Date();

    addonRecord.statusHistory.push({
      status: req.body.fulfillmentStatus,
      notes: req.body.notes || '',
      updatedBy: req.user._id,
    });
    await addonRecord.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`booking:${addonRecord.bookingId}`).emit('service:status-updated', {
        bookingAddonId: addonRecord._id,
        fulfillmentStatus: addonRecord.fulfillmentStatus,
      });
    }

    res.json({ success: true, bookingAddon: addonRecord });
  })
);

// Tasks (Employee Accountability)
router.get(
  '/tasks',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS, ROLES.GUIDE, ROLES.DRIVER, ROLES.HOTEL_PARTNER),
  asyncHandler(async (req, res) => {
    const filter = [...ADMIN_ROLES, ROLES.OPERATIONS].includes(req.user.role)
      ? {}
      : { assignedTo: req.user._id };
    if (req.query.bookingId) filter.bookingId = req.query.bookingId;
    if (req.query.status) filter.status = req.query.status;

    const tasks = await ServiceTask.find(filter)
      .populate('assignedTo', 'fullName role email')
      .sort({ dueDate: 1, createdAt: -1 });
    res.json({ success: true, tasks });
  })
);

router.post(
  '/tasks',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  validateBody(
    z.object({
      bookingId: z.string(),
      bookingServiceId: z.string(),
      taskName: z.string().min(2),
      description: z.string().optional(),
      assignedTo: z.string().optional().nullable(),
      dueDate: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.body.bookingId);
    if (!booking) throw new AppError('Booking not found', 404);

    const task = await ServiceTask.create({
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      bookingServiceId: req.body.bookingServiceId,
      taskName: req.body.taskName,
      description: req.body.description || '',
      assignedTo: req.body.assignedTo || null,
      dueDate: req.body.dueDate ? new Date(req.body.dueDate) : booking.travelStartDate,
      status: req.body.assignedTo ? 'assigned' : 'not_scheduled',
      statusHistory: [{ status: 'created', notes: 'Task created', updatedBy: req.user._id }],
    });

    res.status(201).json({ success: true, task });
  })
);

router.patch(
  '/tasks/:taskId',
  authenticate,
  validateBody(
    z.object({
      status: z.enum(DELIVERY_STATUSES).optional(),
      assignedTo: z.string().optional().nullable(),
      notes: z.string().optional(),
      evidence: z.array(z.string()).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const task = await ServiceTask.findById(req.params.taskId);
    if (!task) throw new AppError('Task not found', 404);

    const isAdminOrOps = [...ADMIN_ROLES, ROLES.OPERATIONS].includes(req.user.role);
    const isAssigned = task.assignedTo && String(task.assignedTo) === String(req.user._id);
    if (!isAdminOrOps && !isAssigned) {
      throw new AppError('Only the assigned employee or admin can update this task.', 403);
    }

    if (req.body.assignedTo !== undefined && isAdminOrOps) task.assignedTo = req.body.assignedTo;
    if (req.body.status) {
      task.status = req.body.status;
      if (req.body.status === 'delivered') task.completedAt = new Date();
    }
    if (req.body.notes !== undefined) task.notes = req.body.notes;
    if (req.body.evidence?.length) task.evidence.push(...req.body.evidence);
    task.statusHistory.push({
      status: task.status,
      notes: req.body.notes || '',
      updatedBy: req.user._id,
    });
    await task.save();

    res.json({ success: true, task });
  })
);

module.exports = router;
