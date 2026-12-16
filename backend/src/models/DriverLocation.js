const mongoose = require('mongoose');

const driverLocationSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    heading: { type: Number, default: 0 },
    speedKmh: { type: Number, default: 0 },
    accuracyMeters: { type: Number, default: 0 },
    recordedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 }, // Retain 30 days
  },
  { timestamps: false }
);

driverLocationSchema.index({ tripId: 1, recordedAt: -1 });

module.exports = mongoose.model('DriverLocation', driverLocationSchema);
