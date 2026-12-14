const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const bookingStore = require('../utils/bookingStore');

const router = express.Router();
const payments = [];
const PAYSTACK_API = 'https://api.paystack.co';

const getSecretKey = () => process.env.PAYSTACK_SECRET_KEY?.trim();

const paystackRequest = async (path, { method = 'GET', body } = {}) => {
  const secretKey = getSecretKey();
  if (!secretKey) {
    const error = new Error('Paystack is not configured.');
    error.statusCode = 503;
    throw error;
  }

  const response = await fetch(`${PAYSTACK_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json();
  if (!response.ok || payload.status === false) {
    const error = new Error(payload.message || 'Paystack request failed.');
    error.statusCode = response.status || 502;
    throw error;
  }

  return payload;
};

const markBookingPaid = async (bookingId) => {
  if (!bookingId) return;
  await bookingStore.updateBookingStatus(bookingId, 'Paid - awaiting check-in');
};

const normalizePayment = (payment) => ({
  id: payment.reference || payment.id || `pay_${Date.now()}`,
  email: payment.email,
  amount: Number(payment.amount || 0),
  currency: payment.currency || 'NGN',
  status: payment.status || 'pending',
  createdAt: payment.createdAt || new Date().toISOString(),
  paymentUrl: payment.paymentUrl || '',
  authorizationUrl: payment.authorizationUrl || payment.paymentUrl || '',
});

router.post('/initialize', async (req, res) => {
  const { email, amount, reference, bookingId, metadata } = req.body;
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  let numericAmount = Number(amount);

  if (bookingId && mongoose.connection.readyState === 1) {
    const booking = await Booking.findById(bookingId).lean();
    if (!booking) {
      return res.status(404).json({ message: 'The associated booking could not be found.' });
    }
    numericAmount = Number(booking.total);
  }

  if (!normalizedEmail || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ message: 'Email and amount are required.' });
  }

  const uniqueReference = reference || `VDV-${Date.now()}-${crypto.randomBytes(5).toString('hex')}`;
  const amountInKobo = Math.round(numericAmount * 100);
  const resolvedCallbackUrl = process.env.PAYSTACK_CALLBACK_URL?.trim();

  if (!Number.isSafeInteger(amountInKobo) || amountInKobo < 100) {
    return res.status(400).json({ message: 'A valid payment amount is required.' });
  }

  if (!resolvedCallbackUrl) {
    return res.status(503).json({ message: 'Paystack callback URL is not configured.' });
  }

  let initialized;
  try {
    initialized = await paystackRequest('/transaction/initialize', {
      method: 'POST',
      body: {
  email: normalizedEmail,
  amount: amountInKobo,
  currency: 'NGN',
  reference: uniqueReference,
  callback_url: resolvedCallbackUrl,
  channels: ['card', 'bank_transfer', 'ussd', 'zap', 'opay', 'bank'],
  metadata: {
    ...(metadata && typeof metadata === 'object' ? metadata : {}),
    hotel: 'Villa Da Vinci Hotels',
    booking_id: typeof bookingId === 'string' ? bookingId : '',
  },
},
    });
  } catch (error) {
    console.error('Paystack initialization failed:', error.message);
    return res.status(error.statusCode || 502).json({ message: error.message });
  }

  const paymentPayload = {
    email: normalizedEmail,
    amount: numericAmount,
    currency: 'NGN',
    reference: uniqueReference,
    status: 'pending',
    paymentUrl: initialized.data.authorization_url,
    authorizationUrl: initialized.data.authorization_url,
    bookingId: typeof bookingId === 'string' ? bookingId : '',
    metadata: metadata && typeof metadata === 'object' ? metadata : {},
    createdAt: new Date().toISOString(),
  };

  if (mongoose.connection.readyState === 1) {
    const payment = await Payment.create(paymentPayload);
    await bookingStore.updateBookingStatus(paymentPayload.bookingId, 'Payment pending');
    return res.json({
      status: 'success',
      message: 'Payment initialized successfully.',
      data: normalizePayment(payment.toObject()),
    });
  }

  payments.push(paymentPayload);
  await bookingStore.updateBookingStatus(paymentPayload.bookingId, 'Payment pending');
  return res.json({
    status: 'success',
    message: 'Payment initialized successfully.',
    data: normalizePayment(paymentPayload),
  });
});

router.post('/verify', async (req, res) => {
  const { reference } = req.body;

  if (!reference) {
    return res.status(400).json({ message: 'Reference is required.' });
  }

  let verified;
  try {
    verified = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
  } catch (error) {
    console.error('Paystack verification failed:', error.message);
    return res.status(error.statusCode || 502).json({ message: error.message });
  }

  if (verified.data.status !== 'success') {
    if (['failed', 'abandoned'].includes(verified.data.status)) {
      if (mongoose.connection.readyState === 1) {
        const payment = await Payment.findOneAndUpdate(
          { reference },
          { status: 'failed', paystackStatus: verified.data.status },
          { new: true }
        );
        if (payment) {
          await bookingStore.updateBookingStatus(payment.bookingId, 'Payment failed - reservation unpaid');
        }
      } else {
        const payment = payments.find((record) => record.reference === reference);
        if (payment) {
          payment.status = 'failed';
          payment.paystackStatus = verified.data.status;
          await bookingStore.updateBookingStatus(payment.bookingId, 'Payment failed - reservation unpaid');
        }
      }
    }

    return res.status(400).json({
      status: 'failed',
      message: 'Payment has not been completed successfully.',
      data: { reference, status: verified.data.status },
    });
  }

  if (mongoose.connection.readyState === 1) {
    const existingPayment = await Payment.findOne({ reference }).lean();
    if (existingPayment) {
      const expectedAmountKobo = Math.round(Number(existingPayment.amount) * 100);
      if (Number(verified.data.amount) !== expectedAmountKobo ||
          String(verified.data.currency || 'NGN').toUpperCase() !== 'NGN') {
        return res.status(400).json({
          status: 'failed',
          message: 'The verified transaction amount or currency does not match this booking.',
        });
      }
    }

    const payment = await Payment.findOneAndUpdate(
      { reference },
      {
        status: 'success',
        paystackStatus: verified.data.status,
        paidAt: verified.data.paid_at ? new Date(verified.data.paid_at) : new Date(),
      },
      { new: true, upsert: true }
    );
    await markBookingPaid(payment.bookingId);

    return res.json({
      status: 'success',
      message: 'Payment verified successfully.',
      data: normalizePayment(payment.toObject()),
    });
  }

  const payment = payments.find((record) => record.reference === reference) || {
    reference,
    status: 'pending',
    amount: 0,
    currency: 'NGN',
  };

  payment.status = 'success';
  await markBookingPaid(payment.bookingId);

  return res.json({
    status: 'success',
    message: 'Payment verified successfully.',
    data: normalizePayment(payment),
  });
});

router.post('/webhook', async (req, res) => {
  const secretKey = getSecretKey();
  const signature = req.headers['x-paystack-signature'];

  if (!secretKey || typeof signature !== 'string' || !req.rawBody) {
    return res.status(401).send('Invalid webhook request.');
  }

  const expectedSignature = crypto.createHmac('sha512', secretKey).update(req.rawBody).digest('hex');
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (signatureBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
    return res.status(401).send('Invalid webhook signature.');
  }

  const event = req.body;
  if (event.event === 'charge.success' || event.event === 'charge.failed') {
    const paymentSucceeded = event.event === 'charge.success';
    const data = event.data || {};
    const reference = data.reference;

    if (reference) {
      const updates = {
        status: paymentSucceeded ? 'success' : 'failed',
        paystackStatus: data.status || (paymentSucceeded ? 'success' : 'failed'),
        ...(paymentSucceeded ? { paidAt: data.paid_at ? new Date(data.paid_at) : new Date() } : {}),
      };

      if (mongoose.connection.readyState === 1) {
        const payment = await Payment.findOneAndUpdate({ reference }, updates, { new: true });
        if (payment) {
          await bookingStore.updateBookingStatus(
            payment.bookingId,
            paymentSucceeded ? 'Paid - awaiting check-in' : 'Payment failed - reservation unpaid'
          );
        }
      } else {
        const payment = payments.find((record) => record.reference === reference);
        if (payment) {
          Object.assign(payment, updates);
          await bookingStore.updateBookingStatus(
            payment.bookingId,
            paymentSucceeded ? 'Paid - awaiting check-in' : 'Payment failed - reservation unpaid'
          );
        }
      }
    }
  }

  return res.sendStatus(200);
});

module.exports = router;
