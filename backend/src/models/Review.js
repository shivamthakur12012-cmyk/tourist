const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    bookingCode: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    touristId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tourist' },
    touristName: { type: String, required: true },
    touristCountry: { type: String, default: '' },
    targetType: {
      type: String,
      enum: ['guide', 'driver', 'hotel', 'service', 'overall'],
      required: true,
      index: true,
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, default: null, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 150, default: '' },
    comment: { type: String, required: true, maxlength: 2000 },
    photos: [{ type: String }],
    isVerifiedBooking: { type: Boolean, default: true },
    moderationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved',
      index: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate reviews for the same booking and targetType
reviewSchema.index({ bookingId: 1, userId: 1, targetType: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
