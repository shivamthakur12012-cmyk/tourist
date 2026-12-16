const mongoose = require('mongoose');

const partnerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['hotel', 'transport', 'experience', 'travel_assistance'],
      required: true,
      index: true,
    },
    contactName: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    city: { type: String, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['pending', 'verified', 'suspended'],
      default: 'pending',
      index: true,
    },
    contractReference: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Partner', partnerSchema);
