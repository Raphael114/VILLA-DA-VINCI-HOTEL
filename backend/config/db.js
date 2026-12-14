const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    console.log('MongoDB URI not provided');
    return false;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('MongoDB connected successfully');
    return true;
  } catch (error) {
    console.warn(
      `MongoDB unavailable: ${error.message}. Continuing in demo mode.`
    );
    return false;
  }
};

module.exports = connectDB;