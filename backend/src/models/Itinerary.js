const mongoose = require('mongoose');

const itineraryStopSchema = new mongoose.Schema(
  {
    destinationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination' },
    name: { type: String, required: true },
    city: { type: String, default: '' },
    category: {
      type: String,
      enum: ['airport', 'hotel', 'sightseeing', 'meal', 'shopping', 'cultural', 'departure'],
      default: 'sightseeing',
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    plannedTime: { type: String, default: '09:00' },
    durationMinutes: { type: Number, default: 90 },
    travelTimeMinutes: { type: Number, default: 25 },
    status: {
      type: String,
      enum: ['upcoming', 'in_progress', 'visited', 'skipped', 'cancelled'],
      default: 'upcoming',
    },
    geofenceArrivedAt: { type: Date },
    visitedAt: { type: Date },
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    confirmedByName: { type: String, default: '' },
    confirmedByRole: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { _id: true }
);

const itineraryDaySchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, required: true },
    date: { type: Date, required: true },
    title: { type: String, required: true },
    startTime: { type: String, default: '08:30' },
    hotelPickup: { type: String, default: '' },
    returnHotel: { type: String, default: '' },
    mealStops: [{ type: String }],
    breaks: [{ type: String }],
    routeSummary: { type: String, default: '' },
    guideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Guide', default: null },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', default: null },
    stops: [itineraryStopSchema],
  },
  { _id: true }
);

const itinerarySchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true,
      index: true,
    },
    bookingCode: { type: String, required: true },
    days: [itineraryDaySchema],
    lastUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Itinerary', itinerarySchema);
