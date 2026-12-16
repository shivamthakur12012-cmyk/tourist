const mongoose = require('mongoose');
const { PAYMENT_STATUSES } = require('../config/constants');

const invoiceLineItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    category: { type: String, default: 'service' },
    quantity: { type: Number, default: 1 },
    unitPrice: { type: Number, required: true },
    pricingUnit: { type: String, default: 'per_booking' },
    totalPrice: { type: Number, required: true },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    bookingCode: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    invoiceType: {
      type: String,
      enum: ['initial', 'addon_supplemental', 'final'],
      default: 'initial',
    },
    billingDetails: {
      fullName: String,
      email: String,
      countryOfResidence: String,
      nationality: String,
      phone: String,
    },
    lineItems: [invoiceLineItemSchema],
    currency: { type: String, default: 'USD' },
    subtotal: { type: Number, required: true },
    taxRate: { type: Number, default: 0.18 },
    taxAmount: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Invoice', invoiceSchema);
