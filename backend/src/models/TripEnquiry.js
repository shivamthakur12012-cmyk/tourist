const mongoose = require('mongoose');
const { OFFICIAL_SERVICE_LIST } = require('../config/constants');

const tripEnquirySchema = new mongoose.Schema(
  {
    enquiryCode: { type: String, required: true, unique: true, index: true },
    regions: [{ type: String }],
    interests: [{ type: String }],
    startingCity: { type: String, required: true },
    endCity: { type: String, required: true },
    startingDate: { type: Date, required: true },
    endDate: { type: Date, default: null },
    tripDuration: { type: String, default: '6 to 10 Days' },
    budgetPerPerson: { type: String, default: 'USD 2,001 to USD 5,000' },
    accommodationCategory: { type: String, default: '4 Star Premium' },
    preferredServiceCode: {
      type: String,
      enum: OFFICIAL_SERVICE_LIST,
      default: 'COMPLETE_TOURIST_PACKAGE',
    },
    contactName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    callingCode: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    countryOfResidence: { type: String, required: true, trim: true },
    specialRequirements: { type: String, default: '' },
    status: {
      type: String,
      enum: ['new', 'contacted', 'converted_to_booking', 'closed'],
      default: 'new',
      index: true,
    },
    sheetsSyncStatus: {
      type: String,
      enum: ['not_configured', 'synced', 'failed'],
      default: 'not_configured',
    },
    sheetsSyncedAt: { type: Date, default: null },
    sheetsSyncError: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TripEnquiry', tripEnquirySchema);
