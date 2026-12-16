const mongoose = require('mongoose');

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    relationship: { type: String, trim: true, default: '' },
    callingCode: { type: String, trim: true, default: '+' },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const touristSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    fullName: { type: String, required: true, trim: true },
    countryOfResidence: { type: String, required: true, trim: true },
    nationality: { type: String, required: true, trim: true },
    callingCode: { type: String, required: true, trim: true, default: '+1' },
    phone: { type: String, required: true, trim: true },
    preferredLanguage: { type: String, default: 'English', trim: true },
    defaultTravelersCount: { type: Number, min: 1, max: 30, default: 2 },
    preferredDestinations: [{ type: String, trim: true }],
    hotelPreference: {
      type: String,
      enum: ['budget', 'economy', 'premium', 'luxury', 'five_star'],
      default: 'premium',
    },
    budgetRange: {
      min: { type: Number, default: 1000 },
      max: { type: Number, default: 5000 },
      currency: { type: String, default: 'USD' },
    },
    emergencyContact: { type: emergencyContactSchema, default: () => ({}) },
    // Sensitive passport details encrypted at rest & excluded by default
    passportEncrypted: { type: String, select: false, default: '' },
    passportLast4: { type: String, default: '' },
    passportNationality: { type: String, default: '' },
    passportExpiryDate: { type: Date },
    dataConsentAcceptedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Tourist', touristSchema);
