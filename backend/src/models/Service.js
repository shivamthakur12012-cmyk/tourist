const mongoose = require('mongoose');
const { OFFICIAL_SERVICE_LIST } = require('../config/constants');

const checklistTemplateSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    order: { type: Number, default: 0 },
    conditionalOnAddonCategory: { type: String, default: '' },
  },
  { _id: false }
);

const serviceSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      enum: OFFICIAL_SERVICE_LIST,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tagline: { type: String, trim: true, default: '' },
    description: { type: String, required: true },
    ctaLabel: { type: String, required: true, trim: true },
    basePrice: { type: Number, required: true, min: 0 },
    pricingUnit: {
      type: String,
      enum: ['per_person', 'per_day', 'per_booking'],
      default: 'per_booking',
    },
    currency: { type: String, default: 'USD' },
    features: [{ type: String, trim: true }],
    images: [{ type: String }],
    availability: {
      isAvailable: { type: Boolean, default: true },
      maxDailyBookings: { type: Number, default: 50 },
      supportedCircuits: [{ type: String, default: 'Golden Triangle' }],
    },
    checklistTemplate: [checklistTemplateSchema],
    displayOrder: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Service', serviceSchema);
