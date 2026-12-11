const express = require('express');
const nodemailer = require('nodemailer');

const router = express.Router();
const laundryNotificationEmail = 'infovilladavincihotel@gmail.com';
const laundryNotificationPhone = '2347044488349';
const serviceTypes = {
  washDry: 'Wash & dry',
  pressing: 'Pressing',
  dryCleaning: 'Dry cleaning',
};
const requestAttemptsByIp = new Map();
const rateLimitWindowMs = 15 * 60 * 1000;
const rateLimitMax = 5;

const sendSms = async (message) => {
  const response = await fetch('https://api.ng.termii.com/api/sms/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: process.env.TERMII_API_KEY,
      to: laundryNotificationPhone,
      from: process.env.TERMII_SENDER_ID,
      sms: message,
      type: 'plain',
      channel: 'dnd',
    }),
  });
  const result = await response.json();

  if (!response.ok || result.code !== 'ok') {
    throw new Error(result.message || 'Termii could not send the laundry notification.');
  }
};

const sendEmail = async (subject, text) => {
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: smtpPort,
    secure: process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE.toLowerCase() === 'true'
      : smtpPort === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await transporter.sendMail({
    from: `"Villa Da Vinci Hotels" <${process.env.SMTP_USER}>`,
    to: laundryNotificationEmail,
    subject,
    text,
  });
};

router.post('/', async (req, res) => {
  const guestName = typeof req.body.guestName === 'string' ? req.body.guestName.trim() : '';
  const roomNumber = typeof req.body.roomNumber === 'string' ? req.body.roomNumber.trim() : '';
  const serviceType = req.body.serviceType;

  if (!guestName || guestName.length > 120 || !roomNumber || roomNumber.length > 20 ||
      typeof serviceType !== 'string' || !serviceTypes[serviceType]) {
    return res.status(400).json({ message: 'Provide a guest name, valid room number, and laundry service type.' });
  }

  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const hasSmtpConfig = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS &&
    Number.isInteger(smtpPort) && smtpPort > 0 && smtpPort <= 65535;
  if (!hasSmtpConfig) {
    return res.status(503).json({
      message: 'Laundry email is not configured. Set SMTP credentials in the backend environment.',
    });
  }
  const termiiDndEnabled = process.env.TERMII_DND_ENABLED?.toLowerCase() === 'true';
  const hasTermiiConfig = Boolean(
    process.env.TERMII_API_KEY && process.env.TERMII_SENDER_ID && termiiDndEnabled
  );

  const now = Date.now();
  for (const [ip, attempt] of requestAttemptsByIp) {
    if (attempt.resetAt <= now) requestAttemptsByIp.delete(ip);
  }
  const requestIp = req.ip || req.socket.remoteAddress || 'unknown';
  const existingAttempt = requestAttemptsByIp.get(requestIp);
  if (existingAttempt && existingAttempt.count >= rateLimitMax) {
    return res.status(429).json({ message: 'Too many laundry requests. Please try again in 15 minutes.' });
  }
  requestAttemptsByIp.set(requestIp, {
    count: (existingAttempt?.count || 0) + 1,
    resetAt: existingAttempt?.resetAt || now + rateLimitWindowMs,
  });

  const serviceLabel = serviceTypes[serviceType];
  const subject = `Laundry service request - Room ${roomNumber}`;
  const message = [
    'A new laundry service request has been submitted.',
    '',
    `Guest: ${guestName}`,
    `Room: ${roomNumber}`,
    `Service: ${serviceLabel}`,
  ].join('\n');

  const notificationTasks = [sendEmail(subject, message)];
  if (hasTermiiConfig) {
    notificationTasks.push(sendSms(`Laundry request: ${guestName}, room ${roomNumber}, service: ${serviceLabel}.`));
  }
  const notificationResults = await Promise.allSettled(notificationTasks);
  const [emailResult, smsResult] = notificationResults;

  if (emailResult.status === 'rejected') {
    console.error('Laundry email notification failed:', emailResult.reason?.message || emailResult.reason || 'Unknown error');
  }
  if (smsResult?.status === 'rejected') {
    console.error('Laundry SMS notification failed:', smsResult.reason?.message || smsResult.reason || 'Unknown error');
  }

  if (emailResult.status === 'rejected') {
    const smsStatus = !hasTermiiConfig
      ? 'SMS is pending Termii configuration'
      : smsResult.status === 'fulfilled' ? 'SMS was sent' : 'SMS failed';
    return res.status(502).json({
      message: `Laundry email failed; ${smsStatus}. Please contact the hotel directly.`,
    });
  }

  if (!hasTermiiConfig) {
    return res.status(201).json({
      message: 'Laundry request emailed to the hotel. SMS notifications will be enabled once Termii credentials and the DND route are ready.',
      emailSent: true,
      smsSent: false,
    });
  }

  if (smsResult.status === 'rejected') {
    return res.status(201).json({
      message: 'Laundry request emailed to the hotel, but SMS could not be sent. Do not resubmit; the email was delivered.',
      emailSent: true,
      smsSent: false,
    });
  }

  return res.status(201).json({
    message: 'Laundry request sent to the hotel by email and SMS.',
    emailSent: true,
    smsSent: true,
  });
});

module.exports = router;
