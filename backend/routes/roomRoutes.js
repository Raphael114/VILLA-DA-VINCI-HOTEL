const express = require('express');
const mongoose = require('mongoose');
const { hotelData } = require('../data/hotelData');
const Room = require('../models/Room');

const router = express.Router();

const getRoomList = async () => {
  if (mongoose.connection.readyState === 1) {
    return Room.find().lean();
  }

  return hotelData.rooms;
};

router.get('/', async (req, res) => {
  const rooms = await getRoomList();

  res.json({
    hotel: {
      name: hotelData.hotelName,
      tagline: hotelData.tagline,
    },
    facilities: hotelData.facilities,
    rooms,
    dining: hotelData.dining,
    faqs: hotelData.faqs,
  });
});

router.get('/:slug', async (req, res) => {
  let room;

  if (mongoose.connection.readyState === 1) {
    room = await Room.findOne({ slug: req.params.slug }).lean();
  } else {
    room = hotelData.rooms.find((item) => item.slug === req.params.slug);
  }

  if (!room) {
    return res.status(404).json({ message: 'Room not found.' });
  }

  return res.json(room);
});

module.exports = router;
