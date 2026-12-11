const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const Room = require('../models/Room');

const TRAVEL_ADVICE_FEED_URL = 'https://www.gov.uk/foreign-travel-advice.atom';
const EXCHANGE_RATE_URL = 'https://api.frankfurter.dev/v2/rate/usd/ngn';
const LAGOS_TIME_ZONE = 'Africa/Lagos';
const DAY_MS = 24 * 60 * 60 * 1000;
let schedulerStarted = false;
let newsletterRunInProgress = false;
let lastNewsletterAttemptAt = 0;

const getSmtpSettings = () => {
  const port = Number(process.env.SMTP_PORT || 587);
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS ||
      !Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }

  return {
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE.toLowerCase() === 'true'
      : port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  };
};

const createTransporter = () => {
  const settings = getSmtpSettings();
  if (!settings) {
    throw new Error('Newsletter email is not configured. Set SMTP credentials in the backend environment.');
  }
  return nodemailer.createTransport(settings);
};

const getUnsubscribeUrl = (token) => {
  const clientUrl = process.env.CLIENT_URL?.split(',')[0].trim();
  if (!clientUrl) {
    throw new Error('CLIENT_URL is required to create newsletter unsubscribe links.');
  }

  const url = new URL('/newsletter/unsubscribe', clientUrl);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('CLIENT_URL must use HTTP or HTTPS.');
  }
  url.searchParams.set('token', token);
  return url.toString();
};

const decodeXml = (value) => value
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'")
  .replace(/&#39;/g, "'");

const getTagText = (xml, tagName) => {
  const match = xml.match(new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</${tagName}>`, 'i'));
  return match ? match[1] : '';
};

const stripMarkup = (value) => decodeXml(value.replace(/<[^>]*>/g, ' '))
  .replace(/\s+/g, ' ')
  .trim();

const parseTravelAdviceFeed = (xml, now = Date.now()) => {
  const cutoff = now - 7 * DAY_MS;
  return [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)]
    .map(([, entry]) => {
      const title = stripMarkup(getTagText(entry, 'title'));
      const summary = stripMarkup(getTagText(entry, 'summary'));
      const updatedAt = getTagText(entry, 'updated').trim();
      const updatedTimestamp = Date.parse(updatedAt);
      const links = [...entry.matchAll(/<link\b([^>]*)\/?>/gi)].map(([, attributes]) => attributes);
      const alternateLink = links.find((attributes) => /\brel=["']alternate["']/i.test(attributes));
      const href = alternateLink?.match(/\bhref=["']([^"']+)["']/i)?.[1] || '';
      const link = decodeXml(href);
      let parsedLink;
      try {
        parsedLink = link ? new URL(link) : null;
      } catch {
        parsedLink = null;
      }

      if (!title || !Number.isFinite(updatedTimestamp) || updatedTimestamp < cutoff ||
          !parsedLink || parsedLink.protocol !== 'https:' || parsedLink.hostname !== 'www.gov.uk' ||
          !parsedLink.pathname.startsWith('/foreign-travel-advice/')) {
        return null;
      }

      return {
        title,
        summary: summary.slice(0, 360),
        link: parsedLink.toString(),
        updatedAt,
      };
    })
    .filter(Boolean)
    .slice(0, 3);
};

const fetchJson = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    throw new Error(`External newsletter data request failed with status ${response.status}.`);
  }
  return response.json();
};

const fetchTravelUpdates = async () => {
  const response = await fetch(TRAVEL_ADVICE_FEED_URL, {
    headers: { Accept: 'application/atom+xml' },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    throw new Error(`Travel-advice feed request failed with status ${response.status}.`);
  }

  const updates = parseTravelAdviceFeed(await response.text());
  return {
    updates,
    sourceUrl: 'https://www.gov.uk/foreign-travel-advice',
  };
};

const getRoomRates = async () => {
  const rooms = await Room.find({}, { category: 1, price: 1 }).lean();
  const ratesByCategory = new Map();
  for (const room of rooms) {
    const price = Number(room.price);
    if (!room.category || !Number.isFinite(price) || price <= 0) continue;
    const currentPrice = ratesByCategory.get(room.category);
    if (currentPrice === undefined || price < currentPrice) {
      ratesByCategory.set(room.category, price);
    }
  }

  const rates = [...ratesByCategory.entries()]
    .map(([category, price]) => ({ category, price }))
    .sort((left, right) => left.price - right.price);
  if (!rates.length) {
    throw new Error('No hotel room rates are available for the daily newsletter.');
  }
  return rates;
};

const getDailyNewsletterContent = async () => {
  const [travel, exchangeRate, roomRates] = await Promise.all([
    fetchTravelUpdates(),
    fetchJson(EXCHANGE_RATE_URL),
    getRoomRates(),
  ]);
  if (!exchangeRate || exchangeRate.base !== 'USD' || exchangeRate.quote !== 'NGN' ||
      !Number.isFinite(Number(exchangeRate.rate))) {
    throw new Error('The exchange-rate service returned an invalid USD/NGN rate.');
  }

  return {
    date: exchangeRate.date,
    travelUpdates: travel.updates,
    travelSourceUrl: travel.sourceUrl,
    roomRates,
    exchangeRate: Number(exchangeRate.rate),
  };
};

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const formatNaira = (amount) => `₦${Number(amount).toLocaleString('en-NG')}`;

const buildDailyNewsletter = (content, unsubscribeUrl) => {
  const travelText = content.travelUpdates.length
    ? content.travelUpdates.map((item) => [
        `- ${item.title}`,
        item.summary,
        item.link,
      ].filter(Boolean).join('\n')).join('\n\n')
    : 'No new GOV.UK travel-advice changes were reported in the last seven days. Check the latest advice below.';
  const travelHtml = content.travelUpdates.length
    ? content.travelUpdates.map((item) => `
        <li>
          <a href="${escapeHtml(item.link)}">${escapeHtml(item.title)}</a>
          ${item.summary ? `<p>${escapeHtml(item.summary)}</p>` : ''}
        </li>`).join('')
    : '<li>No new GOV.UK travel-advice changes were reported in the last seven days. Check the latest advice at the source below.</li>';
  const rateText = content.roomRates
    .map((item) => `${item.category}: from ${formatNaira(item.price)} per night`)
    .join('\n');
  const rateHtml = content.roomRates
    .map((item) => `<li>${escapeHtml(item.category)}: from ${escapeHtml(formatNaira(item.price))} per night</li>`)
    .join('');
  const usdToNgn = `₦${content.exchangeRate.toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
  const text = [
    'Your daily travel update from Villa Da Vinci Hotels',
    `Travel advice updates:\n${travelText}`,
    `Villa Da Vinci room rates:\n${rateText}`,
    `Reference exchange rate (${content.date}): 1 USD = ${usdToNgn}. This is informational, not a bank or cash-exchange quote.`,
    `Travel-advice source: ${content.travelSourceUrl}`,
    'Contains public sector information licensed under the Open Government Licence v3.0.',
    'Exchange-rate source: Frankfurter API (reference rate).',
    `Unsubscribe: ${unsubscribeUrl}`,
    'Villa Da Vinci room rates are subject to availability and may change.',
  ].join('\n\n');
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.55;color:#253b32;max-width:640px;margin:auto">
      <h1 style="font-size:24px">Your daily travel update</h1>
      <p>With compliments from Villa Da Vinci Hotels.</p>
      <h2 style="font-size:18px">Recent travel advice</h2>
      <ul>${travelHtml}</ul>
      <p><a href="${escapeHtml(content.travelSourceUrl)}">Read GOV.UK Foreign Travel Advice</a></p>
      <h2 style="font-size:18px">Villa Da Vinci room rates</h2>
      <ul>${rateHtml}</ul>
      <h2 style="font-size:18px">Currency reference</h2>
      <p>As of ${escapeHtml(content.date)}, 1 USD = ${escapeHtml(usdToNgn)} NGN. This is informational, not a bank or cash-exchange quote.</p>
      <p>Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>. Source: GOV.UK Foreign Travel Advice.<br>
      Exchange-rate source: <a href="https://frankfurter.dev/">Frankfurter API</a>.<br>
      Room rates are subject to availability and may change.</p>
      <p><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe from daily emails</a></p>
    </div>`;
  return { text, html };
};

const sendWelcomeEmail = async (email, token) => {
  const transporter = createTransporter();
  const unsubscribeUrl = getUnsubscribeUrl(token);
  await transporter.sendMail({
    from: `"Villa Da Vinci Hotels" <${process.env.SMTP_USER}>`,
    replyTo: process.env.ADMIN_EMAIL || process.env.SMTP_USER,
    to: email,
    subject: 'You are subscribed to Villa Da Vinci travel updates',
    text: `Thank you for subscribing to daily travel updates and room rates from Villa Da Vinci Hotels. You can unsubscribe any time: ${unsubscribeUrl}`,
    html: `<p>Thank you for subscribing to daily travel updates and room rates from Villa Da Vinci Hotels.</p><p><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe any time</a></p>`,
  });
};

const getLagosDateParts = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LAGOS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
};

const sendDailyNewsletters = async () => {
  if (newsletterRunInProgress || mongoose.connection.readyState !== 1 || !getSmtpSettings() ||
      Date.now() - lastNewsletterAttemptAt < 5 * 60 * 1000) return;
  newsletterRunInProgress = true;
  lastNewsletterAttemptAt = Date.now();

  try {
    const dateParts = getLagosDateParts();
    const today = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
    const pending = await NewsletterSubscriber.find({
      isActive: true,
      lastSentDate: { $ne: today },
      sendingDate: { $ne: today },
    }).select('_id').lean();
    if (!pending.length) return;

    const content = await getDailyNewsletterContent();
    const transporter = createTransporter();
    let sentCount = 0;
    for (const candidate of pending) {
      const subscriber = await NewsletterSubscriber.findOneAndUpdate(
        {
          _id: candidate._id,
          isActive: true,
          lastSentDate: { $ne: today },
          sendingDate: { $ne: today },
        },
        { $set: { sendingDate: today } },
        { new: true }
      ).select('email unsubscribeToken');
      if (!subscriber) continue;

      try {
        const unsubscribeUrl = getUnsubscribeUrl(subscriber.unsubscribeToken);
        const message = buildDailyNewsletter(content, unsubscribeUrl);
        await transporter.sendMail({
          from: `"Villa Da Vinci Hotels" <${process.env.SMTP_USER}>`,
          replyTo: process.env.ADMIN_EMAIL || process.env.SMTP_USER,
          to: subscriber.email,
          subject: `Daily travel update and hotel rates — ${content.date}`,
          text: message.text,
          html: message.html,
        });
        await NewsletterSubscriber.updateOne(
          { _id: subscriber._id },
          { $set: { lastSentDate: today, sendingDate: '' } }
        );
        sentCount += 1;
      } catch (error) {
        await NewsletterSubscriber.updateOne(
          { _id: subscriber._id },
          { $set: { sendingDate: '' } }
        );
        console.error('A daily newsletter email could not be sent:', error.message);
      }
    }

    if (sentCount) {
      console.log(`Sent ${sentCount} daily Villa Da Vinci newsletter email(s).`);
    }
  } catch (error) {
    console.error('Daily newsletter run failed:', error.message);
  } finally {
    newsletterRunInProgress = false;
  }
};

const startNewsletterScheduler = () => {
  if (schedulerStarted) return;
  const sendHour = Number(process.env.NEWSLETTER_SEND_HOUR || 9);
  if (!Number.isInteger(sendHour) || sendHour < 0 || sendHour > 23) {
    console.error('NEWSLETTER_SEND_HOUR must be an integer from 0 to 23.');
    return;
  }

  schedulerStarted = true;
  setInterval(() => {
    const { hour } = getLagosDateParts();
    if (Number(hour) === sendHour) {
      void sendDailyNewsletters();
    }
  }, 30 * 1000);
  console.log(`Daily newsletter scheduled for ${String(sendHour).padStart(2, '0')}:00 Africa/Lagos.`);
};

module.exports = {
  createTransporter,
  getSmtpSettings,
  getUnsubscribeUrl,
  sendWelcomeEmail,
  sendDailyNewsletters,
  startNewsletterScheduler,
  getDailyNewsletterContent,
  fetchTravelUpdates,
  buildDailyNewsletter,
  parseTravelAdviceFeed,
};
