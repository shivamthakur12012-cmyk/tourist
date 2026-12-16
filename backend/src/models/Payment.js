const mongoose = require('mongoose');
const { PAYMENT_STATUSES } = require('../config/constants');

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    bookingCode: { type: String, required: true, index: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    paymentType: {
      type: String,
      enum: ['initial_booking', 'addon_upgrade'],
      default: 'initial_booking',
    },
    gateway: {
      type: String,
      enum: ['stripe', 'razorpay', 'sandbox_card'],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    taxBreakdown: {
      subtotal: { type: Number, default: 0 },
      taxRate: { type: Number, default: 0.18 },
      taxAmount: { type: Number, default: 0 },
      discountAmount: { type: Number, default: 0 },
    },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    gatewayOrderId: { type: String, default: '', index: true },
    gatewayPaymentId: { type: String, default: '', index: true },
    gatewaySignatureVerified: { type: Boolean, default: false },
    webhookVerified: { type: Boolean, default: false },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'initiated',
      index: true,
    },
    failureReason: { type: String, default: '' },
    paidAt: { type: Date },
    addonIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'BookingAddon' }],
    auditHistory: [
      {
        status: String,
        note: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
