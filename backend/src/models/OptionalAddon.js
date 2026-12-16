const mongoose = require('mongoose');
const {
  ADDON_CATEGORIES,
  PRICING_UNITS,
  OFFICIAL_SERVICE_LIST,
} = require('../config/constants');

const optionalAddonSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ADDON_CATEGORIES,
      index: true,
    },
    description: { type: String, required: true },
    image: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    pricingUnit: {
      type: String,
      required: true,
      enum: PRICING_UNITS,
    },
    applicableServices: [
      {
        type: String,
        enum: OFFICIAL_SERVICE_LIST,
        required: true,
      },
    ],
    isOnePerBooking: { type: Boolean, default: false },
    maxQuantity: { type: Number, default: 10, min: 1 },
    isAvailable: { type: Boolean, default: true, index: true },
    requiresFulfillment: { type: Boolean, default: true },
    partnerVerified: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('OptionalAddon', optionalAddonSchema);
