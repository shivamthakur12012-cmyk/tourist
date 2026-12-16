const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    callingCode: { type: String, default: '+91' },
    phone: { type: String, required: true, trim: true },
    profilePhoto: { type: String, default: '' },
    languages: [{ type: String, default: 'English' }],
    licenseNumber: { type: String, required: true, trim: true },
    licenseVerificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected', 'expired'],
      default: 'verified',
      index: true,
    },
    assignedVehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    isAvailable: { type: Boolean, default: true, index: true },
    rating: { type: Number, default: 4.8, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    currentTripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', default: null },
    completedTripsCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Driver', driverSchema);
