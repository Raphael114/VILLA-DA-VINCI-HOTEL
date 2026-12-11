const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    guestName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    roomSlug: { type: String, required: true },
    checkIn: { type: String, required: true },
    checkOut: { type: String, required: true },
    guests: { type: Number, default: 2 },
    total: { type: Number, required: true },
    status: { type: String, default: 'Confirmed' },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
