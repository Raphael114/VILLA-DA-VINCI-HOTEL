const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    roomNumber: { type: String, default: '' },
    price: { type: Number, required: true },
    occupancy: { type: Number, default: 2 },
    bed: { type: String, default: 'Queen bed' },
    status: { type: String, default: 'Available' },
    description: { type: String, default: '' },
    feature: { type: String, default: '' },
    image: { type: String, default: '' },
    amenities: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.models.Room || mongoose.model('Room', roomSchema);
