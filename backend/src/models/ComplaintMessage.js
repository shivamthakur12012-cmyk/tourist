const mongoose = require('mongoose');

const complaintMessageSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderName: { type: String, required: true },
    senderRole: { type: String, required: true },
    message: { type: String, required: true, maxlength: 3000 },
    attachments: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ComplaintMessage', complaintMessageSchema);
