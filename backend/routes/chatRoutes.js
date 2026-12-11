const express = require('express');
const OpenAI = require('openai');
const { hotelData } = require('../data/hotelData');

const router = express.Router();
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

const CONTACT_REQUEST_PATTERN = /\b(contact|email|whatsapp|call|text|phone|mobile|reach|speak|talk|person|human|staff|reception|front desk|support|manager|complaint|feedback)\b/i;

const fallbackResponse = (message) => {
  const lowerMessage = message.trim().toLowerCase();
  const respond = (reply, contactSupport = false) => ({ reply, contactSupport });

  if (CONTACT_REQUEST_PATTERN.test(lowerMessage)) {
    return respond('The hotel team can help with your request. Choose email, WhatsApp, call, or text below.', true);
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(lowerMessage)) {
    return respond('Hello! Welcome to Villa Da Vinci Hotels. I can help with rooms, dining, check-in, amenities, laundry, transport, and events.');
  }

  if (lowerMessage.includes('check-in') || lowerMessage.includes('check in') || lowerMessage.includes('arrival time')) {
    return respond('Check-in begins at 2:00 PM. Early arrival may be available when a room is ready.');
  }

  if (lowerMessage.includes('check-out') || lowerMessage.includes('check out') || lowerMessage.includes('departure time')) {
    return respond('Check-out is at 12:00 PM. Late check-out may be available on request.');
  }

  if (lowerMessage.includes('price') || lowerMessage.includes('rate') || lowerMessage.includes('cost')) {
    const prices = hotelData.rooms.map((room) => Number(room.price)).filter((price) => Number.isFinite(price) && price > 0);
    const lowestPrice = prices.length ? Math.min(...prices) : null;
    return lowestPrice
      ? respond(`Room rates start from ₦${lowestPrice.toLocaleString('en-NG')} per night. Exact rates depend on the room and dates selected.`)
      : respond('Room rates depend on the room and dates selected. Contact the hotel team for current pricing.', true);
  }

  if (lowerMessage.includes('available') || lowerMessage.includes('availability')) {
    return respond('Availability changes with your dates. Please check the room options on the website, or contact the hotel team for a live availability check.', true);
  }

  if (lowerMessage.includes('room') || lowerMessage.includes('stay') || lowerMessage.includes('book') || lowerMessage.includes('reserve')) {
    return respond(`Browse our room options and select Reserve to start a booking. Available room categories include ${[...new Set(hotelData.rooms.map((room) => room.category))].join(', ')}.`);
  }

  if (lowerMessage.includes('dining') || lowerMessage.includes('restaurant') || lowerMessage.includes('food') || lowerMessage.includes('menu')) {
    return respond(`${hotelData.dining.restaurant.title} serves breakfast, lunch, dinner, and private dining. ${hotelData.dining.indoorBar.title} offers cocktails, wine, and a relaxed evening lounge. Contact the team for current menus.`, lowerMessage.includes('menu'));
  }

  if (lowerMessage.includes('bar') || lowerMessage.includes('cocktail') || lowerMessage.includes('drink')) {
    return respond(`${hotelData.dining.indoorBar.title} is a relaxed spot for cocktails, wine tasting, and late-night conversation.`);
  }

  if (lowerMessage.includes('pool') || lowerMessage.includes('swim')) {
    return respond('Villa Chill Poolside offers a peaceful place to unwind by the water. Pool hours are 7:00 AM to 10:00 PM.');
  }

  if (lowerMessage.includes('gym') || lowerMessage.includes('fitness') || lowerMessage.includes('workout')) {
    return respond('The Da Vinci Fitness Studio offers a welcoming space for strength, cardio, and mindful movement.');
  }

  if (lowerMessage.includes('spa') || lowerMessage.includes('wellness')) {
    return respond('Our spa and wellness facilities offer relaxing treatments and restorative experiences. Contact the hotel team for current services and availability.', true);
  }

  if (lowerMessage.includes('laundry') || lowerMessage.includes('pressing') || lowerMessage.includes('dry cleaning')) {
    return respond('Laundry service requests can be submitted through the Request laundry service form on this website.');
  }

  if (lowerMessage.includes('airport') || lowerMessage.includes('transport') || lowerMessage.includes('pickup')) {
    return respond('Private and shared airport transfers can be arranged through our concierge. Contact the hotel to coordinate your arrival.', true);
  }

  if (lowerMessage.includes('payment') || lowerMessage.includes('paystack') || lowerMessage.includes('transfer')) {
    return respond('Payments are completed through the secure Paystack checkout. Available payment methods and transfer instructions appear there during checkout.');
  }

  if (lowerMessage.includes('cancel') || lowerMessage.includes('modify')) {
    return respond('Reservation changes and cancellations depend on the rate selected. Please contact the hotel team with your booking details for assistance.', true);
  }

  if (lowerMessage.includes('event') || lowerMessage.includes('wedding') || lowerMessage.includes('meeting') || lowerMessage.includes('conference')) {
    return respond('We host weddings, corporate meetings, private galas, and conferences. Our team can help tailor a package to your event.', true);
  }

  if (lowerMessage.includes('wifi') || lowerMessage.includes('internet')) {
    return respond('Complimentary high-speed Wi-Fi is available in guest rooms and public areas.');
  }

  if (lowerMessage.includes('family') || lowerMessage.includes('children') || lowerMessage.includes('kids')) {
    return respond('Family rooms and suites are available with flexible bedding and child-friendly amenities.');
  }

  if (lowerMessage.includes('breakfast')) {
    return respond(`Breakfast is served at ${hotelData.dining.restaurant.title}. Breakfast-inclusive packages may also be available when booking.`);
  }

  if (lowerMessage.includes('hours') || lowerMessage.includes('open')) {
    return respond('The front desk is open 24/7, and the pool is open from 7:00 AM to 10:00 PM. Contact the hotel for current restaurant hours.', true);
  }

  if (lowerMessage.includes('parking')) {
    return respond('Secure, ample parking is available for hotel guests.');
  }

  if (lowerMessage.includes('minimart') || lowerMessage.includes('mini mart') || lowerMessage.includes('snack')) {
    return respond('The hotel minimart offers essentials, snacks, and travel necessities.');
  }

  if (lowerMessage.includes('snooker')) {
    return respond('Guests can enjoy casual games and social gatherings in the hotel snooker lounge.');
  }

  if (lowerMessage.includes('location') || lowerMessage.includes('address') || lowerMessage.includes('directions')) {
    return respond('Villa Da Vinci Hotels is at 14c Achi Street, Independence Layout, Enugu State, Nigeria. Contact the hotel if you need help planning your route.', true);
  }

  if (lowerMessage.includes('thank')) {
    return respond('You’re welcome! We look forward to making your Villa Da Vinci stay memorable.');
  }

  return respond('I don’t have confirmed information for that request, but the hotel team can assist you directly. Choose a contact option below.', true);
};

router.post('/message', async (req, res) => {
  const { message } = req.body;

  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ message: 'A message is required.' });
  }

  if (!openai) {
    return res.json(fallbackResponse(message));
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are the Da Vinci AI concierge for ${hotelData.hotelName}. Be warm, concise, and hotel-focused. Use only confirmed facts below. Never invent live room availability, opening hours, cancellation terms, or services. For unavailable information, complaints, or requests to speak to a person, say you are unsure and invite the guest to contact the hotel team; the interface will show email, WhatsApp, call, and text actions. Hotel facts: check-in 2:00 PM; check-out 12:00 PM; pool hours 7:00 AM-10:00 PM; complimentary Wi-Fi; family rooms; secure guest parking; airport transfers by concierge arrangement. Dining: ${hotelData.dining.restaurant.title} serves breakfast, lunch, dinner, and private dining; ${hotelData.dining.indoorBar.title} is the cocktail and wine lounge. Published room rates per night: ${[...new Map(hotelData.rooms.map((room) => [room.category, room.price])).entries()].map(([category, price]) => `${category} ₦${Number(price).toLocaleString('en-NG')}`).join(', ')}. Laundry requests can be submitted through the website laundry form. Contact: infovilladavincihotel@gmail.com, WhatsApp/call/text +2347044488349.`,
        },
        { role: 'user', content: message },
      ],
      temperature: 0.7,
    });

    const fallback = fallbackResponse(message);
    const reply = completion.choices?.[0]?.message?.content || fallback.reply;
    const contactSupport = CONTACT_REQUEST_PATTERN.test(message) || CONTACT_REQUEST_PATTERN.test(reply) || fallback.contactSupport && reply === fallback.reply;
    return res.json({ reply, contactSupport });
  } catch (error) {
    return res.json({ ...fallbackResponse(message), warning: error.message });
  }
});

module.exports = router;
