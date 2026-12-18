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
  console.log('Updated room categories and numbered rooms in MongoDB.');
};



const seedAdminUser = async () => {
  if (mongoose.connection.readyState !== 1) {
    console.log(
      'Skipping administrator seed because MongoDB is unavailable.'
    );
    return;
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  // An email is required to identify the administrator.
  if (!adminEmail) {
    throw new Error('ADMIN_EMAIL must be configured.');
  }

  // Check whether the administrator already exists.
  const existingAdmin = await User.findOne({ email: adminEmail });

  if (existingAdmin) {
    if (existingAdmin.role !== 'admin') {
      throw new Error(
        'The configured administrator email already belongs to a non-admin account.'
      );
    }

    console.log('Administrator account already exists.');
    return;
  }

  // A password is only required when creating a new administrator.
  if (!adminPassword) {
    throw new Error(
      'ADMIN_PASSWORD must be configured to create the administrator account.'
    );
  }

  if (adminPassword.length < 12) {
    throw new Error(
      'ADMIN_PASSWORD must contain at least 12 characters.'
    );
  }

  const bcrypt = require('bcryptjs');

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await User.create({
    name: 'Villa Da Vinci Admin',
    email: adminEmail,
    password: passwordHash,
    role: 'admin',
  });

  console.log('Administrator account created successfully.');
};



const seedBookings = async () => {
  if (process.env.NODE_ENV === 'production') {
  console.log('Skipping sample bookings in production.');
  return;
}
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
