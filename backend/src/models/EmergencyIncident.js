const mongoose = require('mongoose');
const { EMERGENCY_CATEGORIES, EMERGENCY_STATUSES } = require('../config/constants');

const emergencyIncidentSchema = new mongoose.Schema(
  {
    incidentCode: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    touristId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tourist' },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null, index: true },
    bookingCode: { type: String, default: '' },
    category: {
      type: String,
      enum: EMERGENCY_CATEGORIES,
      default: 'other',
      index: true,
    },
    description: { type: String, default: 'Emergency SOS triggered by tourist' },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      accuracyMeters: { type: Number, default: null },
      googleMapsUrl: { type: String, default: '' },
      permissionGranted: { type: Boolean, default: false },
      updatedAt: { type: Date },
    },
    locationSharingActive: { type: Boolean, default: false },
    emergencyContactSnapshot: {
      name: String,
      relationship: String,
      callingCode: String,
      phone: String,
    },
    assignedAgentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: EMERGENCY_STATUSES,
      default: 'sos_triggered',
      index: true,
    },
    actionsTaken: [
      {
        action: String,
        notes: String,
        actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        actorName: String,
        actorRole: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    escalatedAt: { type: Date },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmergencyIncident', emergencyIncidentSchema);
