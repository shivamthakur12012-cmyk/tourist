const express = require('express');
const { z } = require('zod');
const Service = require('../models/Service');
const OptionalAddon = require('../models/OptionalAddon');
const Tourist = require('../models/Tourist');
const Booking = require('../models/Booking');
const BookingService = require('../models/BookingService');
const BookingAddon = require('../models/BookingAddon');
const ServiceTask = require('../models/ServiceTask');
const Itinerary = require('../models/Itinerary');
const Destination = require('../models/Destination');
const Trip = require('../models/Trip');
const Hotel = require('../models/Hotel');
const Guide = require('../models/Guide');
const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const Complaint = require('../models/Complaint');
const EmergencyIncident = require('../models/EmergencyIncident');
const Review = require('../models/Review');
const {
  ADMIN_ROLES,
  ROLES,
  OFFICIAL_SERVICE_LIST,
  BOOKING_STATUSES,
} = require('../config/constants');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { calculateBookingQuote, round2 } = require('../utils/pricing');
const { generateBookingCode, generateInvoiceNumber } = require('../utils/generators');
const { logAudit } = require('../utils/audit');
const { createAndDispatchNotification } = require('../utils/notify');
const env = require('../config/env');

const router = express.Router();

async function ensureBookingAccess(booking, user) {
  if ([...ADMIN_ROLES, ROLES.OPERATIONS, ROLES.CUSTOMER_SUPPORT, ROLES.EMERGENCY_SUPPORT].includes(user.role)) {
    return true;
  }
  if (user.role === ROLES.TOURIST && String(booking.userId) === String(user._id)) {
    return true;
  }
  if (user.role === ROLES.GUIDE) {
    const guide = await Guide.findOne({ userId: user._id });
    if (guide && booking.guideId && String(booking.guideId) === String(guide._id)) {
      return true;
    }
  }
  if (user.role === ROLES.DRIVER) {
    const driver = await Driver.findOne({ userId: user._id });
    if (driver && booking.driverId && String(booking.driverId) === String(driver._id)) {
      return true;
    }
  }
  if (user.role === ROLES.HOTEL_PARTNER && booking.hotelId) {
    const hotel = await Hotel.findById(booking.hotelId).populate('partnerId');
    if (hotel?.partnerId && String(hotel.partnerId.userId) === String(user._id)) {
      return true;
    }
  }
  return false;
}

const quoteSchema = z.object({
  serviceCode: z.enum(OFFICIAL_SERVICE_LIST),
  travelStartDate: z.string(),
  travelEndDate: z.string(),
  travelersCount: z.number().int().min(1).max(30).default(2),
  selectedAddons: z
    .array(
      z.object({
        addonId: z.string(),
        quantity: z.number().int().min(1).max(50).optional(),
      })
    )
    .default([]),
  discountCode: z.string().optional().default(''),
});

// Authoritative Quote Calculation
router.post(
  '/quote',
  validateBody(quoteSchema),
  asyncHandler(async (req, res) => {
    const { serviceCode, travelStartDate, travelEndDate, travelersCount, selectedAddons, discountCode } =
      req.body;

    const service = await Service.findOne({ code: serviceCode, isActive: true });
    if (!service || !service.availability?.isAvailable) {
      throw new AppError('Selected official service is currently unavailable.', 400);
    }

    const addonsCatalog = await OptionalAddon.find({ isActive: true });
    const quote = calculateBookingQuote({
      service,
      addonsCatalog,
      selectedAddons,
      travelStartDate,
      travelEndDate,
      travelersCount,
      discountCode,
    });

    res.json({
      success: true,
      service: {
        _id: service._id,
        code: service.code,
        name: service.name,
        basePrice: service.basePrice,
        pricingUnit: service.pricingUnit,
        features: service.features,
      },
      quote: {
        ...quote,
        resolvedAddons: quote.resolvedAddons.map((r) => ({
          addonId: r.addon._id,
          name: r.addon.name,
          category: r.addon.category,
          quantity: r.quantity,
          multiplier: r.multiplier,
          unitPrice: r.unitPrice,
          pricingUnit: r.pricingUnit,
          lineSubtotal: r.lineSubtotal,
          discountAmount: r.discountAmount,
          taxAmount: r.taxAmount,
          finalAmount: r.finalAmount,
        })),
      },
    });
  })
);

const createBookingSchema = z.object({
  serviceCode: z.enum(OFFICIAL_SERVICE_LIST),
  travelStartDate: z.string(),
  travelEndDate: z.string(),
  travelersCount: z.number().int().min(1).max(30),
  destinations: z.array(z.string()).min(1),
  languagePreference: z.string().default('English'),
  hotelPreference: z.enum(['budget', 'economy', 'premium', 'luxury', 'five_star']).default('premium'),
  budgetRange: z
    .object({
      min: z.number().min(0).optional(),
      max: z.number().min(0).optional(),
    })
    .optional(),
  arrivalDetails: z
    .object({
      portType: z.enum(['airport', 'railway_station', 'bus_terminal']).optional(),
      portName: z.string().optional(),
      arrivalDateTime: z.string().optional(),
      flightOrTrainNumber: z.string().optional(),
      pickupInstructions: z.string().optional(),
    })
    .optional(),
  departureDetails: z
    .object({
      portName: z.string().optional(),
      departureDateTime: z.string().optional(),
      flightOrTrainNumber: z.string().optional(),
    })
    .optional(),
  preferredHotelId: z.string().optional().nullable(),
  preferredGuideId: z.string().optional().nullable(),
  specialRequests: z.string().max(1500).optional(),
  selectedAddons: z
    .array(
      z.object({
        addonId: z.string(),
        quantity: z.number().int().min(1).max(50).optional(),
      })
    )
    .default([]),
  discountCode: z.string().optional().default(''),
  cancellationPolicyAccepted: z.boolean().refine((v) => v === true, {
    message: 'Cancellation policy must be accepted',
  }),
  termsAccepted: z.boolean().refine((v) => v === true, {
    message: 'Terms and conditions must be accepted',
  }),
});

router.post(
  '/',
  authenticate,
  authorize(ROLES.TOURIST, ...ADMIN_ROLES),
  validateBody(createBookingSchema),
  asyncHandler(async (req, res) => {
    const data = req.body;
    const start = new Date(data.travelStartDate);
    const end = new Date(data.travelEndDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      throw new AppError('Invalid travel dates: end date must be on or after start date.', 400);
    }

    const service = await Service.findOne({ code: data.serviceCode, isActive: true });
    if (!service || !service.availability?.isAvailable) {
      throw new AppError('Selected official service is currently unavailable.', 400);
    }

    let tourist = await Tourist.findOne({ userId: req.user._id });
    if (!tourist) {
      tourist = await Tourist.create({
        userId: req.user._id,
        fullName: req.user.fullName,
        countryOfResidence: 'International',
        nationality: 'International',
        callingCode: req.user.callingCode || '+1',
        phone: req.user.phone || '0000000000',
        preferredLanguage: data.languagePreference || 'English',
      });
    }

    const addonsCatalog = await OptionalAddon.find({ isActive: true });
    const quote = calculateBookingQuote({
      service,
      addonsCatalog,
      selectedAddons: data.selectedAddons,
      travelStartDate: data.travelStartDate,
      travelEndDate: data.travelEndDate,
      travelersCount: data.travelersCount,
      discountCode: data.discountCode,
    });

    // Optional verified hotel / guide preference validation
    let hotelId = null;
    if (data.preferredHotelId) {
      const hotel = await Hotel.findOne({
        _id: data.preferredHotelId,
        isActive: true,
        partnerStatus: 'verified',
        isVerifiedAvailability: true,
      });
      if (!hotel) throw new AppError('Selected hotel does not have verified availability.', 400);
      hotelId = hotel._id;
    }

    let guideId = null;
    if (data.preferredGuideId) {
      const guide = await Guide.findOne({
        _id: data.preferredGuideId,
        isActive: true,
        verificationStatus: 'verified',
        'availability.isAvailable': true,
      });
      if (!guide) throw new AppError('Selected guide is not verified or unavailable.', 400);
      guideId = guide._id;
    }

    const bookingCode = generateBookingCode();
    const booking = await Booking.create({
      bookingCode,
      touristId: tourist._id,
      userId: req.user._id,
      serviceId: service._id,
      serviceCode: service.code,
      serviceSnapshot: {
        name: service.name,
        basePrice: service.basePrice,
        pricingUnit: service.pricingUnit,
        currency: service.currency,
        includedFeatures: service.features,
      },
      travelStartDate: start,
      travelEndDate: end,
      durationDays: quote.durationDays,
      travelersCount: quote.travelersCount,
      destinations: data.destinations,
      languagePreference: data.languagePreference,
      hotelPreference: data.hotelPreference,
      budgetRange: data.budgetRange || { min: 1000, max: 5000 },
      arrivalDetails: data.arrivalDetails || {},
      departureDetails: data.departureDetails || {},
      hotelId,
      guideId,
      specialRequests: data.specialRequests || '',
      pricing: {
        currency: quote.currency,
        mainPackagePrice: quote.mainPackagePrice,
        addonsTotal: quote.addonsTotal,
        subtotal: quote.subtotal,
        taxRate: quote.taxRate,
        taxAmount: quote.taxAmount,
        discountCode: quote.discountCode,
        discountAmount: quote.discountAmount,
        finalAmount: quote.finalAmount,
        paidAmount: 0,
      },
      paymentStatus: 'pending',
      bookingStatus: 'pending_payment',
      cancellationPolicyAccepted: true,
      termsAccepted: true,
      timeline: [
        {
          event: 'BOOKING_CREATED',
          description: `Booking ${bookingCode} created for ${service.name}. Awaiting payment.`,
          actorId: req.user._id,
          actorRole: req.user.role,
        },
      ],
    });

    // Build applicable checklist items for the selected service
    const selectedAddonCategories = new Set(quote.resolvedAddons.map((r) => r.addon.category));
    const checklistItems = (service.checklistTemplate || [])
      .filter(
        (tpl) =>
          !tpl.conditionalOnAddonCategory ||
          selectedAddonCategories.has(tpl.conditionalOnAddonCategory)
      )
      .map((tpl) => ({
        key: tpl.key,
        label: tpl.label,
        status: 'pending',
      }));

    const bookingService = await BookingService.create({
      bookingId: booking._id,
      bookingCode,
      serviceId: service._id,
      serviceCode: service.code,
      serviceNameSnapshot: service.name,
      priceSnapshot: quote.mainPackagePrice,
      includedFeaturesSnapshot: service.features,
      paymentStatus: 'pending',
      deliveryStatus: 'not_scheduled',
      checklistItems,
      statusHistory: [
        {
          status: 'not_scheduled',
          notes: 'Service record initialized upon booking creation.',
          updatedBy: req.user._id,
          updatedByRole: req.user.role,
        },
      ],
    });

    const createdAddons = [];
    for (const r of quote.resolvedAddons) {
      const ba = await BookingAddon.create({
        bookingId: booking._id,
        bookingCode,
        serviceId: service._id,
        addonId: r.addon._id,
        addonNameSnapshot: r.addon.name,
        categorySnapshot: r.addon.category,
        quantity: r.quantity,
        multiplier: r.multiplier,
        unitPrice: r.unitPrice,
        pricingUnit: r.pricingUnit,
        taxAmount: r.taxAmount,
        discountAmount: r.discountAmount,
        finalAmount: r.finalAmount,
        paymentStatus: 'pending',
        fulfillmentStatus: r.addon.requiresFulfillment ? 'not_scheduled' : 'scheduled',
        statusHistory: [
          {
            status: 'not_scheduled',
            notes: 'Selected at initial checkout',
            updatedBy: req.user._id,
          },
        ],
      });
      createdAddons.push(ba);
    }

    // Create initial service tasks from checklist
    for (const item of checklistItems) {
      await ServiceTask.create({
        bookingId: booking._id,
        bookingCode,
        bookingServiceId: bookingService._id,
        taskName: item.label,
        status: 'not_scheduled',
        dueDate: start,
      });
    }

    // Create skeleton Itinerary mapped to destination coordinates
    const matchedDests = await Destination.find({
      $or: [
        { city: { $in: data.destinations.map((d) => new RegExp(d, 'i')) } },
        { name: { $in: data.destinations.map((d) => new RegExp(d, 'i')) } },
      ],
      isActive: true,
    });

    const days = [];
    for (let i = 0; i < Math.min(quote.durationDays, 14); i++) {
      const dayDate = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
      const cityName = data.destinations[i % data.destinations.length];
      const cityStops = matchedDests.filter(
        (d) => d.city.toLowerCase() === cityName.toLowerCase()
      );
      days.push({
        dayNumber: i + 1,
        date: dayDate,
        title: `Day ${i + 1}: ${cityName} Exploration`,
        startTime: '08:30',
        hotelPickup: `Hotel Lobby (${cityName})`,
        returnHotel: `Hotel (${cityName})`,
        mealStops: ['Curated Local Heritage Lunch (1:00 PM)'],
        breaks: ['Afternoon Refreshment Break (4:00 PM)'],
        routeSummary: `${cityName} Heritage & Sightseeing Route`,
        guideId: guideId || null,
        stops: cityStops.slice(0, 3).map((d, idx) => ({
          destinationId: d._id,
          name: d.name,
          city: d.city,
          category: 'sightseeing',
          coordinates: d.coordinates,
          plannedTime: idx === 0 ? '09:00' : idx === 1 ? '11:30' : '15:00',
          durationMinutes: Math.round((d.estimatedVisitHours || 2) * 60),
          status: 'upcoming',
        })),
      });
    }

    const itinerary = await Itinerary.create({
      bookingId: booking._id,
      bookingCode,
      days,
      lastUpdatedBy: req.user._id,
    });

    // Create initial invoice
    const invoiceLineItems = [
      {
        label: service.name,
        category: 'main_service',
        quantity: 1,
        unitPrice: quote.mainPackagePrice,
        pricingUnit: service.pricingUnit,
        totalPrice: quote.mainPackagePrice,
      },
      ...quote.resolvedAddons.map((r) => ({
        label: r.addon.name,
        category: r.addon.category,
        quantity: r.quantity * r.multiplier,
        unitPrice: r.unitPrice,
        pricingUnit: r.pricingUnit,
        totalPrice: r.lineSubtotal,
      })),
    ];

    const invoice = await Invoice.create({
      invoiceNumber: generateInvoiceNumber(),
      bookingId: booking._id,
      bookingCode,
      userId: req.user._id,
      invoiceType: 'initial',
      billingDetails: {
        fullName: tourist.fullName,
        email: req.user.email,
        countryOfResidence: tourist.countryOfResidence,
        nationality: tourist.nationality,
        phone: `${tourist.callingCode} ${tourist.phone}`,
      },
      lineItems: invoiceLineItems,
      currency: quote.currency,
      subtotal: quote.subtotal,
      taxRate: quote.taxRate,
      taxAmount: quote.taxAmount,
      discountAmount: quote.discountAmount,
      totalAmount: quote.finalAmount,
      paidAmount: 0,
      paymentStatus: 'pending',
    });

    const io = req.app.get('io');
    if (io) {
      io.to('role:admin').emit('booking:created', { bookingId: booking._id, bookingCode });
    }

    await logAudit({
      req,
      action: 'BOOKING_CREATED',
      resourceType: 'Booking',
      resourceId: booking._id,
      bookingId: booking._id,
      details: { bookingCode, serviceCode: service.code, finalAmount: quote.finalAmount },
    });

    res.status(201).json({
      success: true,
      booking,
      bookingService,
      bookingAddons: createdAddons,
      itinerary,
      invoice,
    });
  })
);

// List Bookings (strictly role-scoped)
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { status, serviceCode, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role === ROLES.TOURIST) {
      filter.userId = req.user._id;
    } else if (req.user.role === ROLES.GUIDE) {
      const guide = await Guide.findOne({ userId: req.user._id });
      if (!guide) return res.json({ success: true, bookings: [], total: 0 });
      filter.guideId = guide._id;
    } else if (req.user.role === ROLES.DRIVER) {
      const driver = await Driver.findOne({ userId: req.user._id });
      if (!driver) return res.json({ success: true, bookings: [], total: 0 });
      filter.driverId = driver._id;
    } else if (
      ![...ADMIN_ROLES, ROLES.OPERATIONS, ROLES.CUSTOMER_SUPPORT, ROLES.EMERGENCY_SUPPORT].includes(
        req.user.role
      )
    ) {
      throw new AppError('Unauthorized to list bookings', 403);
    }

    if (status) filter.bookingStatus = status;
    if (serviceCode) filter.serviceCode = serviceCode;
    if (search) filter.bookingCode = new RegExp(search.trim(), 'i');

    const skip = (Number(page) - 1) * Number(limit);
    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('touristId', 'fullName countryOfResidence nationality callingCode phone preferredLanguage')
        .populate('hotelId', 'name category city rating address')
        .populate('guideId', 'name languages rating profilePhoto')
        .populate('driverId', 'name phone profilePhoto rating')
        .populate('vehicleId', 'name category registrationNumber capacity hasAC')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Booking.countDocuments(filter),
    ]);

    res.json({ success: true, bookings, total, page: Number(page), limit: Number(limit) });
  })
);

// Get Central Booking Hub by ID or Booking Code
router.get(
  '/:idOrCode',
  authenticate,
  asyncHandler(async (req, res) => {
    const { idOrCode } = req.params;
    const query = idOrCode.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: idOrCode }
      : { bookingCode: idOrCode.toUpperCase() };

    const booking = await Booking.findOne(query)
      .populate('touristId', 'fullName countryOfResidence nationality callingCode phone preferredLanguage emergencyContact')
      .populate('hotelId')
      .populate('guideId')
      .populate('driverId')
      .populate('vehicleId');

    if (!booking) throw new AppError('Booking not found', 404);

    const allowed = await ensureBookingAccess(booking, req.user);
    if (!allowed) throw new AppError('Forbidden: cannot access this booking', 403);

    const [
      bookingService,
      bookingAddons,
      serviceTasks,
      itinerary,
      trips,
      payments,
      invoices,
      complaints,
      emergencyIncidents,
      reviews,
    ] = await Promise.all([
      BookingService.findOne({ bookingId: booking._id }).populate('assignedEmployeeId', 'fullName role email'),
      BookingAddon.find({ bookingId: booking._id }).populate('assignedTo', 'fullName role'),
      ServiceTask.find({ bookingId: booking._id }).populate('assignedTo', 'fullName role'),
      Itinerary.findOne({ bookingId: booking._id }),
      Trip.find({ bookingId: booking._id }).populate('driverId', 'name phone profilePhoto').populate('vehicleId', 'name category registrationNumber'),
      Payment.find({ bookingId: booking._id }).sort({ createdAt: -1 }),
      Invoice.find({ bookingId: booking._id }).sort({ createdAt: -1 }),
      Complaint.find({ bookingId: booking._id }).sort({ createdAt: -1 }),
      EmergencyIncident.find({ bookingId: booking._id }).sort({ createdAt: -1 }),
      Review.find({ bookingId: booking._id }),
    ]);

    res.json({
      success: true,
      booking,
      bookingService,
      bookingAddons,
      serviceTasks,
      itinerary,
      trips,
      payments,
      invoices,
      complaints,
      emergencyIncidents,
      reviews,
    });
  })
);

// Assign Hotel / Guide / Driver / Vehicle (Admin)
const assignResourcesSchema = z.object({
  hotelId: z.string().optional().nullable(),
  hotelRoomType: z.string().optional(),
  hotelConfirmationStatus: z.enum(['pending', 'confirmed', 'unavailable']).optional(),
  guideId: z.string().optional().nullable(),
  driverId: z.string().optional().nullable(),
  vehicleId: z.string().optional().nullable(),
});

router.patch(
  '/:id/assign-resources',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  validateBody(assignResourcesSchema),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new AppError('Booking not found', 404);

    const { hotelId, hotelRoomType, hotelConfirmationStatus, guideId, driverId, vehicleId } = req.body;
    const io = req.app.get('io');

    if (hotelId) {
      const hotel = await Hotel.findById(hotelId);
      if (!hotel || !hotel.isActive || hotel.partnerStatus !== 'verified') {
        throw new AppError('Cannot assign unverified or inactive hotel.', 400);
      }
      booking.hotelId = hotel._id;
      if (hotelRoomType) booking.hotelRoomType = hotelRoomType;
      booking.hotelConfirmationStatus = hotelConfirmationStatus || 'confirmed';
    }

    if (guideId) {
      const guide = await Guide.findById(guideId);
      if (!guide || guide.verificationStatus !== 'verified' || !guide.availability?.isAvailable) {
        throw new AppError('Guide must be verified and available before assignment.', 400);
      }
      booking.guideId = guide._id;
      if (guide.userId) {
        await createAndDispatchNotification({
          io,
          userId: guide.userId,
          bookingId: booking._id,
          bookingCode: booking.bookingCode,
          title: 'New Tour Assignment',
          message: `You have been assigned as guide for booking ${booking.bookingCode}.`,
          type: 'assignment',
          link: '/guide',
        });
      }
    }

    if (driverId) {
      const driver = await Driver.findById(driverId);
      if (!driver || driver.licenseVerificationStatus !== 'verified' || !driver.isAvailable) {
        throw new AppError('Driver must have verified license and be available.', 400);
      }
      booking.driverId = driver._id;
      if (!vehicleId && driver.assignedVehicleId) {
        booking.vehicleId = driver.assignedVehicleId;
      }
      if (driver.userId) {
        await createAndDispatchNotification({
          io,
          userId: driver.userId,
          bookingId: booking._id,
          bookingCode: booking.bookingCode,
          title: 'New Driver Assignment',
          message: `You have been assigned to booking ${booking.bookingCode}.`,
          type: 'assignment',
          link: '/driver',
        });
      }
    }

    if (vehicleId) {
      const vehicle = await Vehicle.findById(vehicleId);
      if (!vehicle || !vehicle.isAvailable || !vehicle.insuranceVerified) {
        throw new AppError('Vehicle must be available with verified insurance.', 400);
      }
      booking.vehicleId = vehicle._id;
    }

    if (
      booking.paymentStatus === 'paid' &&
      ['confirmed', 'pending_payment'].includes(booking.bookingStatus) &&
      (booking.guideId || booking.driverId || booking.hotelId)
    ) {
      booking.bookingStatus = 'services_assigned';
    }

    booking.timeline.push({
      event: 'RESOURCES_ASSIGNED',
      description: 'Operations team updated hotel/guide/driver/vehicle assignments.',
      actorId: req.user._id,
      actorRole: req.user.role,
    });
    await booking.save();

    await createAndDispatchNotification({
      io,
      userId: booking.userId,
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      title: 'Trip Services Assigned',
      message: `Your IndiaCompanion concierge has assigned travel resources for ${booking.bookingCode}.`,
      type: 'assignment',
      link: `/dashboard?booking=${booking.bookingCode}`,
    });

    if (io) {
      io.to(`booking:${booking._id}`).emit('booking:updated', {
        bookingId: booking._id,
        bookingCode: booking.bookingCode,
        bookingStatus: booking.bookingStatus,
      });
    }

    await logAudit({
      req,
      action: 'BOOKING_RESOURCES_ASSIGNED',
      resourceType: 'Booking',
      resourceId: booking._id,
      bookingId: booking._id,
      details: req.body,
    });

    res.json({ success: true, booking });
  })
);

// Update Booking Status
router.patch(
  '/:id/status',
  authenticate,
  authorize(...ADMIN_ROLES, ROLES.OPERATIONS),
  validateBody(z.object({ bookingStatus: z.enum(BOOKING_STATUSES), note: z.string().optional() })),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new AppError('Booking not found', 404);

    booking.bookingStatus = req.body.bookingStatus;
    if (req.body.bookingStatus === 'completed') booking.completedAt = new Date();
    if (req.body.bookingStatus === 'cancelled') booking.cancelledAt = new Date();

    booking.timeline.push({
      event: `STATUS_${req.body.bookingStatus.toUpperCase()}`,
      description: req.body.note || `Booking status updated to ${req.body.bookingStatus}`,
      actorId: req.user._id,
      actorRole: req.user.role,
    });
    await booking.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`booking:${booking._id}`).emit('booking:updated', {
        bookingId: booking._id,
        bookingStatus: booking.bookingStatus,
      });
    }

    res.json({ success: true, booking });
  })
);

// Post-booking Add-on Request (Step: display service & price -> obtain tourist approval -> payment/complimentary)
router.post(
  '/:id/addons/request',
  authenticate,
  authorize(ROLES.TOURIST, ...ADMIN_ROLES),
  validateBody(
    z.object({
      addonId: z.string(),
      quantity: z.number().int().min(1).max(20).default(1),
      isComplimentary: z.boolean().optional(),
      notes: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new AppError('Booking not found', 404);
    if (req.user.role === ROLES.TOURIST && String(booking.userId) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }

    const addon = await OptionalAddon.findById(req.body.addonId);
    if (!addon || !addon.isActive || !addon.isAvailable) {
      throw new AppError('Add-on is currently unavailable', 400);
    }
    if (!addon.applicableServices.includes(booking.serviceCode)) {
      throw new AppError('Add-on is not applicable to this booking service', 400);
    }
    if (addon.isOnePerBooking) {
      const exists = await BookingAddon.findOne({ bookingId: booking._id, addonId: addon._id });
      if (exists) {
        throw new AppError('This one-per-booking add-on is already on the booking.', 409);
      }
    }

    const service = await Service.findById(booking.serviceId);
    const quote = calculateBookingQuote({
      service: { ...service.toObject(), basePrice: 0 },
      addonsCatalog: [addon],
      selectedAddons: [{ addonId: String(addon._id), quantity: req.body.quantity }],
      travelStartDate: booking.travelStartDate,
      travelEndDate: booking.travelEndDate,
      travelersCount: booking.travelersCount,
    });

    const line = quote.resolvedAddons[0];
    const isAdminComplimentary = ADMIN_ROLES.includes(req.user.role) && Boolean(req.body.isComplimentary);
    const approvalStatus = req.user.role === ROLES.TOURIST ? 'approved' : 'pending_approval';

    const bookingAddon = await BookingAddon.create({
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      serviceId: booking.serviceId,
      addonId: addon._id,
      addonNameSnapshot: addon.name,
      categorySnapshot: addon.category,
      quantity: line.quantity,
      multiplier: line.multiplier,
      unitPrice: line.unitPrice,
      pricingUnit: line.pricingUnit,
      taxAmount: isAdminComplimentary ? 0 : line.taxAmount,
      discountAmount: 0,
      finalAmount: isAdminComplimentary ? 0 : line.finalAmount,
      isPostBookingUpgrade: true,
      touristApprovalStatus: isAdminComplimentary ? 'approved' : approvalStatus,
      paymentStatus: isAdminComplimentary ? 'paid' : 'pending',
      isComplimentary: isAdminComplimentary,
      fulfillmentStatus: 'not_scheduled',
      notes: req.body.notes || '',
      statusHistory: [
        {
          status: 'requested',
          notes: isAdminComplimentary
            ? 'Added as authorized complimentary upgrade'
            : 'Post-booking add-on requested',
          updatedBy: req.user._id,
        },
      ],
    });

    // Update booking totals only after payment or complimentary approval
    if (isAdminComplimentary) {
      booking.timeline.push({
        event: 'COMPLIMENTARY_ADDON_ADDED',
        description: `Complimentary add-on "${addon.name}" added.`,
        actorId: req.user._id,
        actorRole: req.user.role,
      });
      await booking.save();
    } else {
      await createAndDispatchNotification({
        io: req.app.get('io'),
        userId: booking.userId,
        bookingId: booking._id,
        bookingCode: booking.bookingCode,
        title: 'Additional Service Request',
        message: `Add-on "${addon.name}" (\$${line.finalAmount}) is ready for your approval and payment.`,
        type: 'booking',
        link: `/dashboard?booking=${booking.bookingCode}`,
      });
    }

    res.status(201).json({ success: true, bookingAddon });
  })
);

// Tourist approves or rejects proposed add-on
router.patch(
  '/:id/addons/:bookingAddonId/approve',
  authenticate,
  authorize(ROLES.TOURIST, ...ADMIN_ROLES),
  validateBody(z.object({ decision: z.enum(['approved', 'rejected']) })),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new AppError('Booking not found', 404);
    if (req.user.role === ROLES.TOURIST && String(booking.userId) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }

    const bookingAddon = await BookingAddon.findOne({
      _id: req.params.bookingAddonId,
      bookingId: booking._id,
    });
    if (!bookingAddon) throw new AppError('Booking add-on not found', 404);

    bookingAddon.touristApprovalStatus = req.body.decision;
    if (req.body.decision === 'rejected') {
      bookingAddon.fulfillmentStatus = 'cancelled';
    }
    bookingAddon.statusHistory.push({
      status: req.body.decision,
      notes: `Tourist ${req.body.decision} post-booking add-on.`,
      updatedBy: req.user._id,
    });
    await bookingAddon.save();

    res.json({ success: true, bookingAddon });
  })
);

// Cancel booking
router.post(
  '/:id/cancel',
  authenticate,
  authorize(ROLES.TOURIST, ...ADMIN_ROLES),
  validateBody(z.object({ reason: z.string().min(3).max(500) })),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new AppError('Booking not found', 404);
    if (req.user.role === ROLES.TOURIST && String(booking.userId) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }
    if (['completed', 'cancelled'].includes(booking.bookingStatus)) {
      throw new AppError(`Booking is already ${booking.bookingStatus}`, 400);
    }

    booking.bookingStatus = 'cancelled';
    booking.cancellationReason = req.body.reason;
    booking.cancelledAt = new Date();
    booking.timeline.push({
      event: 'BOOKING_CANCELLED',
      description: req.body.reason,
      actorId: req.user._id,
      actorRole: req.user.role,
    });
    await booking.save();

    await BookingService.updateMany(
      { bookingId: booking._id, deliveryStatus: { $ne: 'delivered' } },
      { deliveryStatus: 'cancelled' }
    );

    await logAudit({
      req,
      action: 'BOOKING_CANCELLED',
      resourceType: 'Booking',
      resourceId: booking._id,
      bookingId: booking._id,
      details: { reason: req.body.reason },
    });

    res.json({ success: true, booking });
  })
);

module.exports = router;
