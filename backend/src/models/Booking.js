const mongoose = require('mongoose');
const {
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  OFFICIAL_SERVICE_LIST,
} = require('../config/constants');

const bookingTimelineSchema = new mongoose.Schema(
  {
    event: { type: String, required: true },
    description: { type: String, default: '' },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorRole: { type: String, default: 'system' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    touristId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tourist',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    serviceCode: {
      type: String,
      required: true,
      enum: OFFICIAL_SERVICE_LIST,
      index: true,
    },
    // Immutable historical price & feature snapshot
    serviceSnapshot: {
      name: { type: String, required: true },
      basePrice: { type: Number, required: true },
      pricingUnit: { type: String, required: true },
      currency: { type: String, default: 'USD' },
      includedFeatures: [{ type: String }],
    },
    travelStartDate: { type: Date, required: true },
    travelEndDate: { type: Date, required: true },
    durationDays: { type: Number, required: true, min: 1 },
    travelersCount: { type: Number, required: true, min: 1, max: 30 },
    destinations: [{ type: String, trim: true }],
    languagePreference: { type: String, default: 'English' },
    hotelPreference: {
      type: String,
      enum: ['budget', 'economy', 'premium', 'luxury', 'five_star'],
      default: 'premium',
    },
    budgetRange: {
      min: { type: Number, default: 1000 },
      max: { type: Number, default: 5000 },
    },
    arrivalDetails: {
      portType: { type: String, enum: ['airport', 'railway_station', 'bus_terminal'], default: 'airport' },
      portName: { type: String, default: '' },
      arrivalDateTime: { type: Date },
      flightOrTrainNumber: { type: String, default: '' },
      pickupInstructions: { type: String, default: '' },
    },
    departureDetails: {
      portName: { type: String, default: '' },
      departureDateTime: { type: Date },
      flightOrTrainNumber: { type: String, default: '' },
    },
    specialRequests: { type: String, default: '' },
    // Assigned resources
    hotelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', default: null },
    hotelRoomType: { type: String, default: '' },
    hotelConfirmationStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'unavailable'],
      default: 'pending',
    },
    guideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Guide', default: null },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', default: null },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    // Financial totals calculated strictly by backend
    pricing: {
      currency: { type: String, default: 'USD' },
      mainPackagePrice: { type: Number, required: true, min: 0 },
      addonsTotal: { type: Number, default: 0, min: 0 },
      subtotal: { type: Number, required: true, min: 0 },
      taxRate: { type: Number, default: 0.18 },
      taxAmount: { type: Number, default: 0, min: 0 },
      discountCode: { type: String, default: '' },
      discountAmount: { type: Number, default: 0, min: 0 },
      finalAmount: { type: Number, required: true, min: 0 },
      paidAmount: { type: Number, default: 0, min: 0 },
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
      index: true,
    },
    bookingStatus: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'pending_payment',
      index: true,
    },
    cancellationPolicyAccepted: { type: Boolean, default: true },
    termsAccepted: { type: Boolean, default: true },
    cancellationReason: { type: String, default: '' },
    cancelledAt: { type: Date },
    completedAt: { type: Date },
    timeline: [bookingTimelineSchema],
  },
  { timestamps: true }
);

bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ travelStartDate: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
