const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    bookingCode: { type: String, default: '' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'registration',
        'booking',
        'payment',
        'assignment',
        'trip',
        'delivery',
        'complaint',
        'emergency',
        'system',
      ],
      default: 'system',
    },
    channelsSent: [{ type: String, enum: ['in_app', 'email', 'sms', 'whatsapp'] }],
    isRead: { type: Boolean, default: false, index: true },
    link: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
