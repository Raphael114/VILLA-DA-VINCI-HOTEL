const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const { getSmtpSettings, sendWelcomeEmail } = require('../services/newsletterService');

const router = express.Router();
const subscriptionAttemptsByIp = new Map();
const rateLimitWindowMs = 15 * 60 * 1000;
const rateLimitMax = 5;

router.post('/subscribe', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ message: 'Enter a valid email address.' });
  }
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Newsletter subscriptions are temporarily unavailable.' });
  }
  if (!getSmtpSettings()) {
    return res.status(503).json({ message: 'Newsletter email is not configured on the server.' });
  }
  if (!process.env.CLIENT_URL) {
    return res.status(503).json({ message: 'Newsletter unsubscribe links are not configured on the server.' });
  }

  const now = Date.now();
  for (const [ip, attempt] of subscriptionAttemptsByIp) {
    if (attempt.resetAt <= now) subscriptionAttemptsByIp.delete(ip);
  }
  const requestIp = req.ip || req.socket.remoteAddress || 'unknown';
  const existingAttempt = subscriptionAttemptsByIp.get(requestIp);
  if (existingAttempt && existingAttempt.count >= rateLimitMax) {
    return res.status(429).json({ message: 'Too many subscription attempts. Please try again later.' });
  }
  subscriptionAttemptsByIp.set(requestIp, {
    count: (existingAttempt?.count || 0) + 1,
    resetAt: existingAttempt?.resetAt || now + rateLimitWindowMs,
  });

  let subscriber;
  const unsubscribeToken = crypto.randomBytes(32).toString('hex');
  try {
    subscriber = await NewsletterSubscriber.findOne({ email });
    if (subscriber?.isActive) {
      return res.json({ message: 'This email is already subscribed to daily updates.' });
    }

    if (!subscriber) {
      subscriber = new NewsletterSubscriber({ email, unsubscribeToken });
    } else {
      subscriber.unsubscribeToken = unsubscribeToken;
      subscriber.subscribedAt = new Date();
      subscriber.lastSentDate = '';
      subscriber.sendingDate = '';
    }
    subscriber.isActive = false;
    await subscriber.save();

    await sendWelcomeEmail(email, unsubscribeToken);

    subscriber.isActive = true;
    await subscriber.save();
    return res.status(201).json({
      message: 'You are subscribed. Daily travel updates and hotel rates will arrive by email.',
    });
  } catch (error) {
    console.error('Newsletter subscription failed:', error.message);
    if (subscriber?._id) {
      await NewsletterSubscriber.updateOne({ _id: subscriber._id }, { $set: { isActive: false } });
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This email is already subscribed.' });
    }
    return res.status(502).json({ message: 'We could not complete the subscription. Please try again later.' });
  }
});

router.post('/unsubscribe', async (req, res) => {
  const token = typeof req.body?.token === 'string'
    ? req.body.token
    : typeof req.query.token === 'string'
      ? req.query.token
      : '';
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({ message: 'This unsubscribe link is invalid.' });
  }
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Unsubscribe is temporarily unavailable. Please try again later.' });
  }

  try {
    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { unsubscribeToken: token, isActive: true },
      { $set: { isActive: false, sendingDate: '' } },
      { new: true }
    );
    if (!subscriber) {
      return res.status(404).json({ message: 'This link is invalid or the email is already unsubscribed.' });
    }
    return res.json({ message: 'You have been unsubscribed from daily emails.' });
  } catch (error) {
    console.error('Newsletter unsubscribe failed:', error.message);
    return res.status(500).json({ message: 'We could not process the unsubscribe request. Please try again.' });
  }
});

module.exports = router;
