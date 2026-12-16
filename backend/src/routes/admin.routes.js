const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const User = require('../models/User');
const Tourist = require('../models/Tourist');
const Booking = require('../models/Booking');
const BookingService = require('../models/BookingService');
const Guide = require('../models/Guide');
const Driver = require('../models/Driver');
const Hotel = require('../models/Hotel');
const Trip = require('../models/Trip');
const Complaint = require('../models/Complaint');
const EmergencyIncident = require('../models/EmergencyIncident');
const Payment = require('../models/Payment');
const Refund = require('../models/Refund');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const PlatformSetting = require('../models/PlatformSetting');
const { ADMIN_ROLES, ROLES } = require('../config/constants');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { getIntegrationStatus } = require('../utils/notify');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// Admin Dashboard Overview KPIs
router.get(
  '/overview',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  asyncHandler(async (_req, res) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const [
      totalTourists,
      totalBookings,
      todaysArrivals,
      upcomingArrivals,
      activeTours,
      activeDrivers,
      availableGuides,
      hotelBookings,
      pendingAssignments,
      servicesInProgress,
      servicesDelivered,
      pendingComplaints,
      criticalEmergencies,
      paidAgg,
      pendingPaymentBookings,
      refundsAgg,
    ] = await Promise.all([
      Tourist.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({
        'arrivalDetails.arrivalDateTime': { $gte: startOfToday, $lte: endOfToday },
      }),
      Booking.countDocuments({
        travelStartDate: { $gt: endOfToday },
        bookingStatus: { $nin: ['cancelled', 'completed'] },
      }),
      Booking.countDocuments({ bookingStatus: 'tour_in_progress' }),
      Trip.countDocuments({ status: 'in_progress' }),
      Guide.countDocuments({ verificationStatus: 'verified', 'availability.isAvailable': true }),
      Booking.countDocuments({ hotelId: { $ne: null } }),
      Booking.countDocuments({
        paymentStatus: 'paid',
        $or: [{ guideId: null }, { driverId: null }],
        bookingStatus: { $nin: ['cancelled', 'completed'] },
      }),
      BookingService.countDocuments({ deliveryStatus: 'in_progress' }),
      BookingService.countDocuments({ deliveryStatus: 'delivered' }),
      Complaint.countDocuments({ status: { $nin: ['resolved', 'closed'] } }),
      EmergencyIncident.countDocuments({ status: { $ne: 'resolved' } }),
      Payment.aggregate([
        { $match: { status: { $in: ['paid', 'partially_refunded'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Booking.countDocuments({ paymentStatus: 'pending', bookingStatus: { $ne: 'cancelled' } }),
      Refund.aggregate([
        { $match: { status: 'processed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    res.json({
      success: true,
      kpis: {
        totalTourists,
        totalBookings,
        todaysArrivals,
        upcomingArrivals,
        activeTours,
        activeDrivers,
        availableGuides,
        hotelBookings,
        pendingAssignments,
        servicesInProgress,
        servicesDelivered,
        pendingComplaints,
        criticalEmergencies,
        revenue: paidAgg[0]?.total || 0,
        pendingPayments: pendingPaymentBookings,
        refunds: refundsAgg[0]?.total || 0,
      },
      integrations: getIntegrationStatus(),
    });
  })
);

// Tourists Directory
router.get(
  '/tourists',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.CUSTOMER_SUPPORT, ROLES.EMERGENCY_SUPPORT),
  asyncHandler(async (_req, res) => {
    const tourists = await Tourist.find()
      .populate('userId', 'email emailVerified isActive lastLoginAt')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, tourists });
  })
);

// Staff & User Account Management
router.get(
  '/users',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  asyncHandler(async (req, res) => {
    const filter = req.query.role ? { role: req.query.role } : {};
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json({ success: true, users: users.map((u) => u.toSafeJSON()) });
  })
);

// Create Employee / Admin Account (Super Admin for Admin/SuperAdmin creation; Admin for staff)
router.post(
  '/users',
  authenticate,
  authorize(...ADMIN_ROLES),
  validateBody(
    z.object({
      fullName: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(8),
      role: z.enum(Object.values(ROLES)),
      callingCode: z.string().optional(),
      phone: z.string().optional(),
      preferredLanguage: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    if (
      ADMIN_ROLES.includes(req.body.role) &&
      req.user.role !== ROLES.SUPER_ADMIN
    ) {
      throw new AppError('Only Super Admin can create Admin or Super Admin accounts.', 403);
    }

    const exists = await User.findOne({ email: req.body.email.toLowerCase() });
    if (exists) throw new AppError('Email already registered', 409);

    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await User.create({
      fullName: req.body.fullName,
      email: req.body.email.toLowerCase(),
      passwordHash,
      role: req.body.role,
      callingCode: req.body.callingCode || '+91',
      phone: req.body.phone || '',
      preferredLanguage: req.body.preferredLanguage || 'English',
      emailVerified: true,
    });

    await logAudit({
      req,
      action: 'STAFF_USER_CREATED',
      resourceType: 'User',
      resourceId: user._id,
      details: { role: user.role, email: user.email },
    });

    res.status(201).json({ success: true, user: user.toSafeJSON() });
  })
);

router.patch(
  '/users/:id/status',
  authenticate,
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  validateBody(
    z.object({
      isActive: z.boolean().optional(),
      role: z.enum(Object.values(ROLES)).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    if (req.body.role && req.user.role !== ROLES.SUPER_ADMIN) {
      throw new AppError('Only Super Admin can modify user roles.', 403);
    }
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('User not found', 404);
    if (req.body.isActive !== undefined) user.isActive = req.body.isActive;
    if (req.body.role) user.role = req.body.role;
    await user.save();

    await logAudit({
      req,
      action: 'USER_ACCOUNT_MODIFIED',
      resourceType: 'User',
      resourceId: user._id,
      details: req.body,
    });

    res.json({ success: true, user: user.toSafeJSON() });
  })
);

// Reports & Analytics
router.get(
  '/reports',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (_req, res) => {
    const [
      bookingsByService,
      bookingsByStatus,
      complaintsByCategory,
      tripsByStatus,
      employeePerformance,
    ] = await Promise.all([
      Booking.aggregate([
        {
          $group: {
            _id: '$serviceCode',
            count: { $sum: 1 },
            totalValue: { $sum: '$pricing.finalAmount' },
            paidValue: { $sum: '$pricing.paidAmount' },
          },
        },
      ]),
      Booking.aggregate([{ $group: { _id: '$bookingStatus', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Trip.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      BookingService.aggregate([
        { $match: { assignedEmployeeId: { $ne: null } } },
        {
          $group: {
            _id: '$assignedEmployeeId',
            totalAssigned: { $sum: 1 },
            delivered: {
              $sum: { $cond: [{ $eq: ['$deliveryStatus', 'delivered'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    res.json({
      success: true,
      reports: {
        bookingsByService,
        bookingsByStatus,
        complaintsByCategory,
        tripsByStatus,
        employeePerformance,
      },
    });
  })
);

// Audit Logs (Super Admin & Admin)
router.get(
  '/audit-logs',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (_req, res) => {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(150);
    res.json({ success: true, logs });
  })
);

// System Settings (Super Admin)
router.get(
  '/settings',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (_req, res) => {
    const settings = await PlatformSetting.find();
    res.json({ success: true, settings, integrations: getIntegrationStatus() });
  })
);

router.put(
  '/settings',
  authenticate,
  authorize(ROLES.SUPER_ADMIN),
  validateBody(z.object({ key: z.string(), value: z.any(), description: z.string().optional() })),
  asyncHandler(async (req, res) => {
    const setting = await PlatformSetting.findOneAndUpdate(
      { key: req.body.key },
      { value: req.body.value, description: req.body.description || '', updatedBy: req.user._id },
      { upsert: true, new: true }
    );
    await logAudit({
      req,
      action: 'SYSTEM_SETTING_UPDATED',
      resourceType: 'PlatformSetting',
      resourceId: setting._id,
      details: { key: req.body.key },
    });
    res.json({ success: true, setting });
  })
);

// User Notifications
router.get(
  '/notifications',
  authenticate,
  asyncHandler(async (req, res) => {
    const filter = ADMIN_ROLES.includes(req.user.role) && req.query.all === 'true'
      ? {}
      : { userId: req.user._id };
    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(60);
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });
    res.json({ success: true, notifications, unreadCount });
  })
);

router.patch(
  '/notifications/:id/read',
  authenticate,
  asyncHandler(async (req, res) => {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true }
    );
    res.json({ success: true, notification });
  })
);

router.patch(
  '/notifications/read-all',
  authenticate,
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    res.json({ success: true });
  })
);

module.exports = router;
