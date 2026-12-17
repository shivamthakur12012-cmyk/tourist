const mongoose = require('mongoose');
const { HOTEL_CATEGORIES } = require('../config/constants');

const roomTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    pricePerNight: { type: Number, required: true, min: 0 },
    maxOccupancy: { type: Number, default: 2 },
    availableRooms: { type: Number, default: 5, min: 0 },
    amenities: [{ type: String }],
  },
  { _id: true }
);

const hotelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: HOTEL_CATEGORIES,
      required: true,
      index: true,
    },
    city: { type: String, required: true, trim: true, index: true },
    airportCode: { type: String, trim: true, uppercase: true, default: '', index: true },
    airportName: { type: String, trim: true, default: '' },
    airportRank: { type: Number, default: 99, min: 1 },
    locationArea: { type: String, trim: true, default: '' },
    tierLabel: { type: String, trim: true, default: '' },
    distanceFromAirportKm: { type: Number, default: null, min: 0 },
    destinationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination' },
    address: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    photos: [{ type: String }],
    facilities: [{ type: String }],
    roomTypes: [roomTypeSchema],
    checkInPolicy: { type: String, default: '2:00 PM' },
    checkOutPolicy: { type: String, default: '11:00 AM' },
    contactDetails: {
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
      managerName: { type: String, default: '' },
    },
    partnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Partner' },
    partnerStatus: {
      type: String,
      enum: ['verified', 'pending', 'inactive'],
      default: 'verified',
      index: true,
    },
    isVerifiedAvailability: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Hotel', hotelSchema);
