const express = require('express');
const { z } = require('zod');
const Destination = require('../models/Destination');
const Airport = require('../models/Airport');
const Hotel = require('../models/Hotel');
const Partner = require('../models/Partner');
const Guide = require('../models/Guide');
const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const PlatformSetting = require('../models/PlatformSetting');
const TripEnquiry = require('../models/TripEnquiry');
const User = require('../models/User');
const env = require('../config/env');
const { isGoogleSheetsConfigured, syncLeadToGoogleSheets } = require('../utils/googleSheets');
const { createAndDispatchNotification } = require('../utils/notify');
const { ADMIN_ROLES, ROLES } = require('../config/constants');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// Destinations & Airports
router.get(
  '/destinations',
  asyncHandler(async (req, res) => {
    const filter = req.query.all === 'true' ? {} : { isActive: true };
    const destinations = await Destination.find(filter).sort({ circuit: 1, city: 1 });
    res.json({ success: true, destinations });
  })
);

router.post(
  '/destinations',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const slug =
      req.body.slug ||
      req.body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const destination = await Destination.create({ ...req.body, slug });
    res.status(201).json({ success: true, destination });
  })
);

const OFFICIAL_AIRPORT_ORDER = ['DEL', 'BOM', 'MAA', 'BLR', 'HYD', 'COK', 'CCU', 'GOI', 'GOX'];

router.get(
  '/airports',
  asyncHandler(async (_req, res) => {
    const airports = await Airport.find({
      isActive: true,
      code: { $in: OFFICIAL_AIRPORT_ORDER },
    }).lean();
    airports.sort(
      (a, b) => OFFICIAL_AIRPORT_ORDER.indexOf(a.code) - OFFICIAL_AIRPORT_ORDER.indexOf(b.code)
    );
    res.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
    res.json({ success: true, airports });
  })
);

// Hotels (only verified availability shown as confirmed)
router.get(
  '/hotels',
  asyncHandler(async (req, res) => {
    const { category, city, airportCode, includeAll } = req.query;
    const filter = includeAll === 'true' ? {} : { isActive: true, partnerStatus: 'verified' };
    if (category) filter.category = category;
    if (city) filter.city = new RegExp(city, 'i');
    if (airportCode) filter.airportCode = String(airportCode).trim().toUpperCase();
    const sortSpec = airportCode
      ? { airportRank: 1, rating: -1 }
      : { airportRank: 1, rating: -1, city: 1 };
    const hotels = await Hotel.find(filter).sort(sortSpec).lean();
    if (includeAll !== 'true') {
      res.set('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=120');
    }
    res.json({ success: true, hotels });
  })
);

router.post(
  '/hotels',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.HOTEL_PARTNER),
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.create(req.body);
    await logAudit({ req, action: 'HOTEL_CREATED', resourceType: 'Hotel', resourceId: hotel._id });
    res.status(201).json({ success: true, hotel });
  })
);

router.put(
  '/hotels/:id',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.HOTEL_PARTNER),
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!hotel) throw new AppError('Hotel not found', 404);
    await logAudit({ req, action: 'HOTEL_UPDATED', resourceType: 'Hotel', resourceId: hotel._id });
    res.json({ success: true, hotel });
  })
);

// Guides
router.get(
  '/guides',
  asyncHandler(async (req, res) => {
    const { language, destination, specialization, includeUnverified } = req.query;
    const filter = { isActive: true };
    if (includeUnverified !== 'true') {
      filter.verificationStatus = 'verified';
    }
    if (language) filter.languages = new RegExp(language, 'i');
    if (destination) filter.destinations = new RegExp(destination, 'i');
    if (specialization) filter.specializations = specialization;

    const guides = await Guide.find(filter).sort({ rating: -1, experienceYears: -1 }).lean();
    if (includeUnverified !== 'true') {
      res.set('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=120');
    }
    res.json({ success: true, guides });
  })
);

router.post(
  '/guides',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const guide = await Guide.create(req.body);
    await logAudit({ req, action: 'GUIDE_CREATED', resourceType: 'Guide', resourceId: guide._id });
    res.status(201).json({ success: true, guide });
  })
);

router.put(
  '/guides/:id',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.GUIDE),
  asyncHandler(async (req, res) => {
    const guide = await Guide.findById(req.params.id);
    if (!guide) throw new AppError('Guide not found', 404);

    if (req.user.role === ROLES.GUIDE && String(guide.userId) !== String(req.user._id)) {
      throw new AppError('Cannot update another guide profile', 403);
    }
    // Guides cannot self-verify
    if (req.user.role === ROLES.GUIDE) {
      delete req.body.verificationStatus;
    }

    Object.assign(guide, req.body);
    await guide.save();
    await logAudit({ req, action: 'GUIDE_UPDATED', resourceType: 'Guide', resourceId: guide._id });
    res.json({ success: true, guide });
  })
);

// Drivers & Vehicles (Admin / Operations)
router.get(
  '/drivers',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  asyncHandler(async (_req, res) => {
    const drivers = await Driver.find({ isActive: true }).populate('assignedVehicleId');
    res.json({ success: true, drivers });
  })
);

router.post(
  '/drivers',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const driver = await Driver.create(req.body);
    res.status(201).json({ success: true, driver });
  })
);

router.put(
  '/drivers/:id',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const driver = await Driver.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('assignedVehicleId');
    if (!driver) throw new AppError('Driver not found', 404);
    res.json({ success: true, driver });
  })
);

router.get(
  '/vehicles',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  asyncHandler(async (_req, res) => {
    const vehicles = await Vehicle.find({ isActive: true }).populate('driverId', 'name phone');
    res.json({ success: true, vehicles });
  })
);

router.post(
  '/vehicles',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const vehicle = await Vehicle.create(req.body);
    res.status(201).json({ success: true, vehicle });
  })
);

router.put(
  '/vehicles/:id',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!vehicle) throw new AppError('Vehicle not found', 404);
    res.json({ success: true, vehicle });
  })
);

// Partners
router.get(
  '/partners',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (_req, res) => {
    const partners = await Partner.find().sort({ createdAt: -1 });
    res.json({ success: true, partners });
  })
);

router.post(
  '/partners',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const partner = await Partner.create(req.body);
    res.status(201).json({ success: true, partner });
  })
);

// Reviews
router.get(
  '/reviews',
  asyncHandler(async (req, res) => {
    const { targetType, targetId, includePending } = req.query;
    const filter = {};
    if (includePending !== 'true') filter.moderationStatus = 'approved';
    if (targetType) filter.targetType = targetType;
    if (targetId) filter.targetId = targetId;

    const reviews = await Review.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    if (includePending !== 'true') {
      res.set('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=120');
    }
    res.json({ success: true, reviews });
  })
);

const createReviewSchema = z.object({
  bookingId: z.string().min(10),
  targetType: z.enum(['guide', 'driver', 'hotel', 'service', 'overall']),
  targetId: z.string().optional().nullable(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(150).optional(),
  comment: z.string().min(5).max(2000),
  photos: z.array(z.string()).optional(),
});

router.post(
  '/reviews',
  authenticate,
  authorize(ROLES.TOURIST),
  validateBody(createReviewSchema),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.body.bookingId);
    if (!booking) throw new AppError('Booking not found', 404);
    if (String(booking.userId) !== String(req.user._id)) {
      throw new AppError('You can only review your own bookings', 403);
    }
    if (booking.paymentStatus !== 'paid') {
      throw new AppError('Reviews can only be submitted for paid bookings', 400);
    }

    const existing = await Review.findOne({
      bookingId: booking._id,
      userId: req.user._id,
      targetType: req.body.targetType,
    });
    if (existing) {
      throw new AppError(`You have already submitted a ${req.body.targetType} review for this booking.`, 409);
    }

    const review = await Review.create({
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      userId: req.user._id,
      touristId: booking.touristId,
      touristName: req.user.fullName,
      targetType: req.body.targetType,
      targetId: req.body.targetId || null,
      rating: req.body.rating,
      title: req.body.title || '',
      comment: req.body.comment,
      photos: req.body.photos || [],
      isVerifiedBooking: true,
      moderationStatus: 'approved',
    });

    // Recalculate target rating if guide or driver or hotel
    if (req.body.targetType === 'guide' && booking.guideId) {
      const guideReviews = await Review.find({ targetType: 'guide', targetId: booking.guideId, moderationStatus: 'approved' });
      if (guideReviews.length > 0) {
        const avg = guideReviews.reduce((s, r) => s + r.rating, 0) / guideReviews.length;
        await Guide.findByIdAndUpdate(booking.guideId, {
          rating: Math.round(avg * 10) / 10,
          reviewCount: guideReviews.length,
        });
      }
    } else if (req.body.targetType === 'driver' && booking.driverId) {
      const driverReviews = await Review.find({ targetType: 'driver', targetId: booking.driverId, moderationStatus: 'approved' });
      if (driverReviews.length > 0) {
        const avg = driverReviews.reduce((s, r) => s + r.rating, 0) / driverReviews.length;
        await Driver.findByIdAndUpdate(booking.driverId, {
          rating: Math.round(avg * 10) / 10,
          reviewCount: driverReviews.length,
        });
      }
    }

    res.status(201).json({ success: true, review });
  })
);

router.patch(
  '/reviews/:id/moderate',
  authenticate,
  authorize(...ADMIN_ROLES),
  validateBody(z.object({ moderationStatus: z.enum(['pending', 'approved', 'rejected']) })),
  asyncHandler(async (req, res) => {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { moderationStatus: req.body.moderationStatus },
      { new: true }
    );
    if (!review) throw new AppError('Review not found', 404);
    res.json({ success: true, review });
  })
);

// Newsletter subscription persisted in PlatformSetting
router.post(
  '/subscribe',
  validateBody(z.object({ email: z.string().email() })),
  asyncHandler(async (req, res) => {
    const email = req.body.email.trim().toLowerCase();
    await PlatformSetting.findOneAndUpdate(
      { key: 'newsletter_subscribers' },
      {
        $setOnInsert: { description: 'Travel update email subscribers' },
        $addToSet: { value: email },
      },
      { upsert: true, new: true }
    );
    res.status(201).json({
      success: true,
      message: 'Subscribed to IndiaCompanion travel updates and destination ideas.',
    });
  })
);

const tripEnquirySchema = z.object({
  regions: z.array(z.string()).default([]),
  interests: z.array(z.string()).min(1, 'Select at least one interest'),
  startingCity: z.string().min(2),
  endCity: z.string().min(2),
  startingDate: z.string(),
  endDate: z.string().optional().nullable(),
  tripDuration: z.string().optional(),
  budgetPerPerson: z.string().optional(),
  accommodationCategory: z.string().optional(),
  preferredServiceCode: z
    .enum([
      'COMPLETE_TOURIST_PACKAGE',
      'PROFESSIONAL_TOURIST_GUIDE',
      'PREMIUM_LUXURY_EXPERIENCE',
    ])
    .optional(),
  contactName: z.string().min(2),
  email: z.string().email(),
  callingCode: z.string().min(1),
  phone: z.string().min(4),
  countryOfResidence: z.string().min(2),
  specialRequirements: z.string().max(2500).optional(),
});

async function syncEnquiryToSheetAndSave(enquiry) {
  const result = await syncLeadToGoogleSheets({
    leadId: enquiry.enquiryCode,
    leadType: 'trip_enquiry',
    fullName: enquiry.contactName,
    email: enquiry.email,
    phone: `${enquiry.callingCode} ${enquiry.phone}`.trim(),
    country: enquiry.countryOfResidence,
    service: enquiry.preferredServiceCode,
    route: `${enquiry.startingCity} -> ${enquiry.endCity}`,
    startingDate: enquiry.startingDate ? enquiry.startingDate.toISOString().slice(0, 10) : '',
    tripDuration: enquiry.tripDuration,
    budgetPerPerson: enquiry.budgetPerPerson,
    accommodationCategory: enquiry.accommodationCategory,
    interests: enquiry.interests,
    specialRequirements: enquiry.specialRequirements,
    submittedAt: enquiry.createdAt?.toISOString?.() || new Date().toISOString(),
  });

  enquiry.sheetsSyncStatus = result.status;
  enquiry.sheetsSyncedAt = result.synced ? new Date() : null;
  enquiry.sheetsSyncError = result.synced ? '' : result.reason || '';
  await enquiry.save();
  return result;
}

router.post(
  '/trip-enquiries',
  validateBody(tripEnquirySchema),
  asyncHandler(async (req, res) => {
    const code = `ENQ-${new Date().getFullYear()}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;

    const enquiry = await TripEnquiry.create({
      enquiryCode: code,
      ...req.body,
      startingDate: new Date(req.body.startingDate),
      endDate: req.body.endDate ? new Date(req.body.endDate) : null,
    });

    const sheetsSync = await syncEnquiryToSheetAndSave(enquiry);

    const io = req.app.get('io');
    const admins = await User.find({ role: { $in: ['admin', 'super_admin'] }, isActive: true });
    for (const adm of admins) {
      await createAndDispatchNotification({
        io,
        userId: adm._id,
        title: `New Trip Enquiry ${code}`,
        message: `${req.body.contactName} (${req.body.countryOfResidence}) requested ${req.body.startingCity} → ${req.body.endCity}.`,
        type: 'booking',
        link: '/admin',
      });
    }

    res.status(201).json({
      success: true,
      enquiry,
      sheetsSync,
      message: `Enquiry ${code} submitted. Our India travel specialist will reply personally.`,
    });
  })
);

router.get(
  '/trip-enquiries',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  asyncHandler(async (_req, res) => {
    const enquiries = await TripEnquiry.find().sort({ createdAt: -1 }).limit(100);
    res.json({
      success: true,
      enquiries,
      sheetsConfigured: isGoogleSheetsConfigured(),
      sheetId: env.GOOGLE_SHEET_ID || '',
    });
  })
);

router.patch(
  '/trip-enquiries/:id/status',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  validateBody(
    z.object({
      status: z.enum(['new', 'contacted', 'converted_to_booking', 'closed']),
    })
  ),
  asyncHandler(async (req, res) => {
    const enquiry = await TripEnquiry.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!enquiry) throw new AppError('Trip enquiry not found', 404);
    res.json({ success: true, enquiry });
  })
);

router.post(
  '/trip-enquiries/:id/sync-sheet',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  asyncHandler(async (req, res) => {
    const enquiry = await TripEnquiry.findById(req.params.id);
    if (!enquiry) throw new AppError('Trip enquiry not found', 404);
    const sheetsSync = await syncEnquiryToSheetAndSave(enquiry);
    res.json({ success: true, enquiry, sheetsSync });
  })
);

module.exports = router;
