const mongoose = require('mongoose');
const { DELIVERY_STATUSES } = require('../config/constants');

const serviceTaskSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    bookingCode: { type: String, required: true },
    bookingServiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BookingService',
      required: true,
      index: true,
    },
    bookingAddonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BookingAddon',
      default: null,
    },
    taskName: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: 'not_scheduled',
      index: true,
    },
    completedAt: { type: Date },
    notes: { type: String, default: '' },
    evidence: [{ type: String }],
    statusHistory: [
      {
        status: String,
        notes: String,
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ServiceTask', serviceTaskSchema);
