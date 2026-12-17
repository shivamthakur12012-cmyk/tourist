const express = require('express');
const { z } = require('zod');
const Service = require('../models/Service');
const OptionalAddon = require('../models/OptionalAddon');
const {
  ADMIN_ROLES,
  OFFICIAL_SERVICE_LIST,
  ADDON_CATEGORIES,
  PRICING_UNITS,
} = require('../config/constants');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// GET strictly the 3 official services
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const includeInactive = req.query.includeInactive === 'true';
    const filter = { code: { $in: OFFICIAL_SERVICE_LIST } };
    if (!includeInactive) filter.isActive = true;

    const services = await Service.find(filter).sort({ displayOrder: 1 }).lean();
    if (!includeInactive) {
      res.set('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=120');
    }
    res.json({ success: true, services });
  })
);

// GET optional add-ons (optionally filtered by serviceCode or category)
router.get(
  '/addons/list',
  asyncHandler(async (req, res) => {
    const { serviceCode, category, includeUnavailable } = req.query;
    const filter = { isActive: true };
    if (includeUnavailable !== 'true') {
      filter.isAvailable = true;
    }
    if (serviceCode && OFFICIAL_SERVICE_LIST.includes(serviceCode)) {
      filter.applicableServices = serviceCode;
    }
    if (category && ADDON_CATEGORIES.includes(category)) {
      filter.category = category;
    }
    const addons = await OptionalAddon.find(filter).sort({ category: 1, price: 1 }).lean();
    if (includeUnavailable !== 'true') {
      res.set('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=120');
    }
    res.json({ success: true, addons });
  })
);

router.get(
  '/:codeOrId',
  asyncHandler(async (req, res) => {
    const { codeOrId } = req.params;
    const query = OFFICIAL_SERVICE_LIST.includes(codeOrId)
      ? { code: codeOrId }
      : codeOrId.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: codeOrId }
      : { slug: codeOrId };

    const service = await Service.findOne(query);
    if (!service) {
      throw new AppError('Official service not found', 404);
    }

    const addons = await OptionalAddon.find({
      applicableServices: service.code,
      isActive: true,
      isAvailable: true,
    }).sort({ category: 1, price: 1 });

    res.json({ success: true, service, addons });
  })
);

// Reject creating new main services beyond the 3 official ones
router.post(
  '/',
  authenticate,
  authorize(...ADMIN_ROLES),
  (_req, _res, next) => {
    next(
      new AppError(
        'Creation of additional main services is disabled by policy. Only the 3 official IndiaCompanion services are permitted.',
        403
      )
    );
  }
);

const updateServiceSchema = z.object({
  name: z.string().min(3).max(120).optional(),
  tagline: z.string().max(240).optional(),
  description: z.string().min(10).optional(),
  ctaLabel: z.string().min(2).max(80).optional(),
  basePrice: z.number().min(0).optional(),
  pricingUnit: z.enum(['per_person', 'per_day', 'per_booking']).optional(),
  features: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  availability: z
    .object({
      isAvailable: z.boolean().optional(),
      maxDailyBookings: z.number().int().min(1).optional(),
      supportedCircuits: z.array(z.string()).optional(),
    })
    .optional(),
});

router.put(
  '/:id',
  authenticate,
  authorize(...ADMIN_ROLES),
  validateBody(updateServiceSchema),
  asyncHandler(async (req, res) => {
    const service = await Service.findById(req.params.id);
    if (!service) throw new AppError('Service not found', 404);

    Object.assign(service, req.body);
    await service.save();

    await logAudit({
      req,
      action: 'SERVICE_UPDATED',
      resourceType: 'Service',
      resourceId: service._id,
      details: { code: service.code, updatedFields: Object.keys(req.body) },
    });

    res.json({ success: true, service });
  })
);

// Admin Add-on Management
const addonSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(120).optional(),
  category: z.enum(ADDON_CATEGORIES),
  description: z.string().min(5),
  image: z.string().optional(),
  price: z.number().min(0),
  currency: z.string().optional(),
  pricingUnit: z.enum(PRICING_UNITS),
  applicableServices: z.array(z.enum(OFFICIAL_SERVICE_LIST)).min(1),
  isOnePerBooking: z.boolean().optional(),
  maxQuantity: z.number().int().min(1).max(50).optional(),
  isAvailable: z.boolean().optional(),
  requiresFulfillment: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

router.post(
  '/addons',
  authenticate,
  authorize(...ADMIN_ROLES),
  validateBody(addonSchema),
  asyncHandler(async (req, res) => {
    const slug =
      req.body.slug ||
      req.body.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const addon = await OptionalAddon.create({ ...req.body, slug });

    await logAudit({
      req,
      action: 'ADDON_CREATED',
      resourceType: 'OptionalAddon',
      resourceId: addon._id,
      details: { name: addon.name, price: addon.price },
    });

    res.status(201).json({ success: true, addon });
  })
);

router.put(
  '/addons/:id',
  authenticate,
  authorize(...ADMIN_ROLES),
  validateBody(addonSchema.partial()),
  asyncHandler(async (req, res) => {
    const addon = await OptionalAddon.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!addon) throw new AppError('Optional add-on not found', 404);

    await logAudit({
      req,
      action: 'ADDON_UPDATED',
      resourceType: 'OptionalAddon',
      resourceId: addon._id,
      details: req.body,
    });

    res.json({ success: true, addon });
  })
);

router.delete(
  '/addons/:id',
  authenticate,
  authorize(...ADMIN_ROLES),
  asyncHandler(async (req, res) => {
    const addon = await OptionalAddon.findByIdAndUpdate(
      req.params.id,
      { isActive: false, isAvailable: false },
      { new: true }
    );
    if (!addon) throw new AppError('Optional add-on not found', 404);
    res.json({ success: true, message: 'Add-on deactivated', addon });
  })
);

module.exports = router;
