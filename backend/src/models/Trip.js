const mongoose = require('mongoose');
const { TRIP_STATUSES } = require('../config/constants');

const tripSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    bookingCode: { type: String, required: true, index: true },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
      index: true,
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
    },
    tripType: {
      type: String,
      enum: ['arrival_pickup', 'hotel_transfer', 'sightseeing', 'departure_drop'],
      default: 'sightseeing',
    },
    pickupLocation: {
      name: { type: String, required: true },
      address: { type: String, default: '' },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    dropLocation: {
      name: { type: String, required: true },
      address: { type: String, default: '' },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    scheduledAt: { type: Date, required: true },
    startedAt: { type: Date },
    completedAt: { type: Date },
    status: {
      type: String,
      enum: TRIP_STATUSES,
      default: 'scheduled',
      index: true,
    },
    // Real-time tracking state (only true when driver explicitly enables sharing)
    locationSharingActive: { type: Boolean, default: false },
    currentLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      heading: { type: Number, default: 0 },
      speedKmh: { type: Number, default: 0 },
      accuracyMeters: { type: Number, default: 0 },
      updatedAt: { type: Date, default: null },
    },
    distanceRemainingKm: { type: Number, default: null },
    etaMinutes: { type: Number, default: null },
    isDelayed: { type: Boolean, default: false },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Trip', tripSchema);
