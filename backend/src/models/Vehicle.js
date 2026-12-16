const mongoose = require('mongoose');
const { VEHICLE_CATEGORIES } = require('../config/constants');

const vehicleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: VEHICLE_CATEGORIES,
      required: true,
      index: true,
    },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    capacity: { type: Number, required: true, min: 1, max: 50 },
    hasAC: { type: Boolean, default: true },
    images: [{ type: String }],
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', default: null },
    isAvailable: { type: Boolean, default: true, index: true },
    insuranceVerified: { type: Boolean, default: true },
    insuranceExpiry: { type: Date },
    documentVerificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'expired', 'rejected'],
      default: 'verified',
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
