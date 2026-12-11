const mongoose = require('mongoose');
const Booking = require('../models/Booking');

const inMemoryBookings = [];

const listBookings = async () => {
  if (mongoose.connection.readyState === 1) {
    return Booking.find().sort({ createdAt: -1 }).lean();
  }

  return inMemoryBookings
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const createBooking = async (payload) => {
  if (mongoose.connection.readyState === 1) {
    const booking = await Booking.create(payload);
    return booking.toObject();
  }

  const booking = { ...payload, _id: new mongoose.Types.ObjectId().toString() };
  inMemoryBookings.unshift(booking);
  return booking;
};

const updateBookingStatus = async (bookingId, status) => {
  if (!bookingId) return null;

  if (mongoose.connection.readyState === 1) {
    return Booking.findByIdAndUpdate(bookingId, { status }, { new: true });
  }

  const booking = inMemoryBookings.find((item) => String(item._id) === String(bookingId));
  if (booking) booking.status = status;
  return booking || null;
};

module.exports = { listBookings, createBooking, updateBookingStatus };
