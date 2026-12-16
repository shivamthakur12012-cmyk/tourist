const mongoose = require('mongoose');
const { DELIVERY_STATUSES, PAYMENT_STATUSES, PRICING_UNITS } = require('../config/constants');

const bookingAddonSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    bookingCode: { type: String, required: true, index: true },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    addonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'OptionalAddon',
      required: true,
    },
    addonNameSnapshot: { type: String, required: true },
    categorySnapshot: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    multiplier: { type: Number, default: 1, min: 1 }, // e.g., nights/days/persons
    unitPrice: { type: Number, required: true, min: 0 },
    pricingUnit: { type: String, enum: PRICING_UNITS, required: true },
    taxAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    finalAmount: { type: Number, required: true, min: 0 },
    isPostBookingUpgrade: { type: Boolean, default: false },
    touristApprovalStatus: {
      type: String,
      enum: ['approved', 'pending_approval', 'rejected'],
      default: 'approved',
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
    },
    isComplimentary: { type: Boolean, default: false },
    fulfillmentStatus: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: 'not_scheduled',
      index: true,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    scheduledAt: { type: Date },
    completedAt: { type: Date },
    notes: { type: String, default: '' },
    evidence: [{ type: String }],
    statusHistory: [
      {
        status: String,
        notes: String,
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('BookingAddon', bookingAddonSchema);
