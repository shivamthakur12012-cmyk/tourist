const mongoose = require('mongoose');

const guideSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    profilePhoto: { type: String, default: '' },
    bio: { type: String, default: '' },
    languages: [{ type: String, trim: true, index: true }],
    qualifications: [{ type: String }],
    experienceYears: { type: Number, default: 3, min: 0 },
    specializations: [
      {
        type: String,
        enum: ['historical', 'heritage', 'cultural', 'food', 'shopping', 'spiritual', 'photography', 'luxury'],
      },
    ],
    destinations: [{ type: String, trim: true, index: true }],
    availability: {
      isAvailable: { type: Boolean, default: true, index: true },
      unavailableDates: [{ type: Date }],
    },
    pricing: {
      dailyRate: { type: Number, default: 80, min: 0 },
      hourlyRate: { type: Number, default: 18, min: 0 },
      currency: { type: String, default: 'USD' },
    },
    rating: { type: Number, default: 4.8, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected', 'suspended'],
      default: 'pending',
      index: true,
    },
    licenseNumber: { type: String, default: '' },
    completedToursCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Guide', guideSchema);
