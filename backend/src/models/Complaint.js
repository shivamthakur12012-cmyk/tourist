const mongoose = require('mongoose');
const {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} = require('../config/constants');

const complaintSchema = new mongoose.Schema(
  {
    complaintCode: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    touristId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tourist' },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null, index: true },
    bookingCode: { type: String, default: '' },
    category: {
      type: String,
      required: true,
      enum: COMPLAINT_CATEGORIES,
      index: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 4000 },
    evidence: [{ type: String }],
    sharedLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      sharedWithPermission: { type: Boolean, default: false },
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'medium',
      index: true,
    },
    assignedAgentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'submitted',
      index: true,
    },
    escalatedToEmergency: { type: Boolean, default: false },
    emergencyIncidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmergencyIncident',
      default: null,
    },
    resolutionNotes: { type: String, default: '' },
    timeline: [
      {
        status: String,
        note: String,
        actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        actorRole: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Complaint', complaintSchema);
