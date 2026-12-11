const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { protect } = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();
const users = [];

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

const buildToken = (user) => jwt.sign(
  { id: String(user._id || user.id), email: user.email, role: user.role },
  process.env.JWT_SECRET || 'hotel-secret',
  { expiresIn: '7d' }
);

const toPublicUser = (user) => ({
  id: String(user._id || user.id),
  name: user.name,
  email: user.email,
  role: user.role,
});

const findUserByEmail = async (email) => {
  const normalizedEmail = normalizeEmail(email);

  if (mongoose.connection.readyState === 1) {
    return User.findOne({ email: normalizedEmail }).lean();
  }

  return users.find((user) => normalizeEmail(user.email) === normalizedEmail) || null;
};

const saveUser = async (user) => {
  if (mongoose.connection.readyState === 1) {
    const createdUser = await User.create(user);
    return createdUser.toObject();
  }

  users.push(user);
  return user;
};

router.post('/signup', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }

  const normalizedEmail = normalizeEmail(email);
  const existingUser = await findUserByEmail(normalizedEmail);

  if (existingUser) {
    return res.status(409).json({ message: 'A user with this email already exists.' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = {
    id: Date.now().toString(),
    name,
    email: normalizedEmail,
    password: hashedPassword,
    role: role === 'admin' ? 'admin' : 'guest',
  };

  const createdUser = await saveUser(user);
  const token = buildToken(createdUser);

  return res.status(201).json({
    token,
    user: toPublicUser(createdUser),
  });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = await findUserByEmail(email);
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  const token = buildToken(user);
  return res.json({
    token,
    user: toPublicUser(user),
  });
});

router.get('/me', protect, async (req, res) => {
  const user = await findUserByEmail(req.user.email);

  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  return res.json(toPublicUser(user));
});

module.exports = router;
