const mongoose = require('mongoose');
const { DELIVERY_STATUSES, PAYMENT_STATUSES } = require('../config/constants');

const checklistItemSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'not_applicable'],
      default: 'pending',
    },
    completedAt: { type: Date },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    notes: { type: String, default: '' },
    evidence: [{ type: String }],
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedByRole: { type: String, default: 'system' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingServiceSchema = new mongoose.Schema(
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
    serviceCode: { type: String, required: true },
    serviceNameSnapshot: { type: String, required: true },
    priceSnapshot: { type: Number, required: true },
    includedFeaturesSnapshot: [{ type: String }],
    // Payment status and delivery status strictly separated
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
    },
    assignedEmployeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    assignedProviderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Partner',
      default: null,
    },
    scheduledAt: { type: Date },
    deliveryStatus: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: 'not_scheduled',
      index: true,
    },
    completedAt: { type: Date },
    deliveryNotes: { type: String, default: '' },
    evidence: [{ type: String }],
    checklistItems: [checklistItemSchema],
    statusHistory: [statusHistorySchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('BookingService', bookingServiceSchema);
