const express = require('express');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const { protect } = require('../middleware/auth');
const Room = require('../models/Room');
const { hotelData } = require('../data/hotelData');
const bookingStore = require('../utils/bookingStore');

const router = express.Router();
const bookingAttemptsByIp = new Map();
const bookingRateLimitWindowMs = 15 * 60 * 1000;
const bookingRateLimitMax = 5;

router.get('/', protect, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required.' });
  }

  const allBookings = await bookingStore.listBookings();
  return res.json({ bookings: allBookings });
});

router.post('/', async (req, res) => {
  const { guestName, email, phone, roomSlug, checkIn, checkOut, guests } = req.body;
  const normalizedName = typeof guestName === 'string' ? guestName.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';
  const hotelEmail = process.env.ADMIN_EMAIL || 'infovilladavincihotel@gmail.com';
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!normalizedName || normalizedName.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
      !/^[+()\d\s.-]{7,25}$/.test(normalizedPhone) || typeof roomSlug !== 'string') {
    return res.status(400).json({ message: 'Please provide a name, valid email, phone number, and room.' });
  }

  const isDateInput = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  const today = new Date().toISOString().slice(0, 10);
  if (!isDateInput(checkIn) || !isDateInput(checkOut) || checkIn < today || checkOut <= checkIn) {
    return res.status(400).json({ message: 'Choose a valid check-in date and a later check-out date.' });
  }

  const missingSmtpSettings = !smtpHost || !smtpUser || !smtpPass || !Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535;
  const now = Date.now();
  for (const [ip, attempt] of bookingAttemptsByIp) {
    if (attempt.resetAt <= now) bookingAttemptsByIp.delete(ip);
  }
  const requestIp = req.ip || req.socket.remoteAddress || 'unknown';
  const existingAttempts = bookingAttemptsByIp.get(requestIp);
  if (existingAttempts && existingAttempts.count >= bookingRateLimitMax) {
    return res.status(429).json({ message: 'Too many reservation requests. Please try again in 15 minutes.' });
  }
  bookingAttemptsByIp.set(requestIp, {
    count: (existingAttempts?.count || 0) + 1,
    resetAt: existingAttempts?.resetAt || now + bookingRateLimitWindowMs,
  });

  let room;
  try {
    room = mongoose.connection.readyState === 1
      ? await Room.findOne({ slug: roomSlug }).lean()
      : hotelData.rooms.find((item) => item.slug === roomSlug);
  } catch (error) {
    console.error('Failed to look up selected room:', error);
    return res.status(500).json({ message: 'The selected room could not be verified. Please try again.' });
  }

  if (!room) {
    return res.status(404).json({ message: 'The selected room could not be found.' });
  }

  const roomPrice = Number(room.price);
  const roomOccupancy = Number(room.occupancy);
  if (!Number.isFinite(roomPrice) || roomPrice <= 0 || !Number.isInteger(roomOccupancy) || roomOccupancy < 1) {
    console.error(`Invalid room configuration for reservation: ${roomSlug}`);
    return res.status(500).json({ message: 'The selected room is not available for reservation right now.' });
  }

  const guestCount = Number(guests);
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > roomOccupancy) {
    return res.status(400).json({ message: `This room accommodates up to ${roomOccupancy} guests.` });
  }

  const nights = (Date.parse(`${checkOut}T00:00:00.000Z`) - Date.parse(`${checkIn}T00:00:00.000Z`)) / 86400000;
  if (nights > 365) {
    return res.status(400).json({ message: 'Reservations can be made for up to 365 nights.' });
  }

  const payload = {
    guestName: normalizedName,
    email: normalizedEmail,
    phone: normalizedPhone,
    roomSlug,
    checkIn,
    checkOut,
    guests: guestCount,
    total: roomPrice * nights,
    status: 'Reserved - unpaid',
    createdAt: new Date().toISOString(),
  };

  let booking;
  try {
    booking = await bookingStore.createBooking(payload);
  } catch (error) {
    console.error('Failed to save reservation request:', error);
    return res.status(500).json({ message: 'The reservation request could not be saved. Please try again.' });
  }

  if (missingSmtpSettings) {
    return res.status(503).json({
      message: 'Your reservation request was recorded, but hotel email is not configured yet. Please contact the hotel to confirm; do not submit the request again.',
      bookingSaved: true,
      booking,
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: process.env.SMTP_SECURE
        ? process.env.SMTP_SECURE.toLowerCase() === 'true'
        : smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
      from: `"Villa Da Vinci Hotels" <${smtpUser}>`,
      to: hotelEmail,
      replyTo: normalizedEmail,
      subject: `New room reservation request - ${room.title}`,
      text: [
        'A new room reservation request has been submitted.',
        '',
        `Guest: ${normalizedName}`,
        `Email: ${normalizedEmail}`,
        `Phone: ${normalizedPhone}`,
        `Room: ${room.title}`,
        `Check-in: ${checkIn}`,
        `Check-out: ${checkOut}`,
        `Guests: ${guestCount}`,
        `Nights: ${nights}`,
        `Estimated total: NGN ${payload.total.toLocaleString('en-NG')}`,
      ].join('\n'),
    });
  } catch (error) {
    console.error('Failed to email reservation request:', error);
    return res.status(502).json({
      message: `Your request was recorded, but the hotel email could not be sent. Please contact ${hotelEmail} or call ${process.env.HOTEL_PHONE || '+2347044488349'}; do not submit the request again.`,
      bookingSaved: true,
      booking,
    });
  }

  return res.status(201).json({ booking, emailSent: true, hotelEmail });
});

module.exports = router;
