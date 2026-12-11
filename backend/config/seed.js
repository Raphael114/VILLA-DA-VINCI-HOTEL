const mongoose = require('mongoose');
const Room = require('../models/Room');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { hotelData } = require('../data/hotelData');

const toRoomDocument = (room) => ({
  slug: room.slug,
  title: room.title,
  category: room.category,
  roomNumber: room.roomNumber,
  price: Number(room.price),
  occupancy: Number(room.occupancy),
  bed: room.bed,
  status: room.status,
  description: room.description,
  feature: room.feature,
  image: room.image,
  amenities: room.amenities || [],
});

const seedRooms = async () => {
  if (mongoose.connection.readyState !== 1) return;

  const roomDocuments = hotelData.rooms.map(toRoomDocument);
  await Room.bulkWrite(roomDocuments.map((room) => ({
    updateOne: {
      filter: { slug: room.slug },
      update: { $set: room },
      upsert: true,
    },
  })));
  await Room.deleteMany({ slug: { $nin: roomDocuments.map((room) => room.slug) } });
  console.log('Updated room categories and numbered rooms in MongoDB.');
};

const seedAdminUser = async () => {
  if (mongoose.connection.readyState !== 1) return;

  const adminEmail = process.env.ADMIN_EMAIL || 'infovilladavincihotel@gmail.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
  if (existingAdmin) return;

  const bcrypt = require('bcryptjs');
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await User.create({
    name: 'Villa Da Vinci Admin',
    email: adminEmail.toLowerCase(),
    password: passwordHash,
    role: 'admin',
  });

  console.log(`Seeded default admin account: ${adminEmail} / ${adminPassword}`);
};

const seedBookings = async () => {
  if (mongoose.connection.readyState !== 1) return;

  await Booking.updateOne(
    { guestName: 'Lena Brooks', email: 'lena@example.com' },
    { $set: { guestName: 'Chidinma Okafor', email: 'chidinma@example.com' } }
  );
  await Booking.updateOne(
    { guestName: 'Owen Carter', email: 'owen@example.com' },
    { $set: { guestName: 'Chukwudi Nwankwo', email: 'chukwudi@example.com' } }
  );

  const count = await Booking.countDocuments();
  if (count > 0) return;

  await Booking.insertMany([
    {
      guestName: 'Chidinma Okafor',
      email: 'chidinma@example.com',
      phone: '+2348000000001',
      roomSlug: 'executive-suite',
      checkIn: '2026-11-18',
      checkOut: '2026-11-21',
      guests: 2,
      total: 1620,
      status: 'Checked in',
    },
    {
      guestName: 'Chukwudi Nwankwo',
      email: 'chukwudi@example.com',
      phone: '+2348000000002',
      roomSlug: 'family-room',
      checkIn: '2026-11-22',
      checkOut: '2026-11-25',
      guests: 4,
      total: 1080,
      status: 'Confirmed',
    },
  ]);

  console.log('Seeded initial bookings.');
};

const seedDatabase = async () => {
  await seedRooms();
  await seedAdminUser();
  await seedBookings();
};

module.exports = seedDatabase;
