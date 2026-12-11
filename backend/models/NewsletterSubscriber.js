const mongoose = require('mongoose');

const newsletterSubscriberSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    unsubscribeToken: {
      type: String,
      required: true,
      unique: true,
      match: /^[a-f0-9]{64}$/i,
    },
    isActive: { type: Boolean, default: false },
    subscribedAt: { type: Date, default: Date.now },
    lastSentDate: { type: String, default: '' },
    sendingDate: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.NewsletterSubscriber ||
  mongoose.model('NewsletterSubscriber', newsletterSubscriberSchema);
