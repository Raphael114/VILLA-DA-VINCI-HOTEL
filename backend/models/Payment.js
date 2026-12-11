const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    email: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'NGN' },
    reference: { type: String, required: true, unique: true },
    status: { type: String, default: 'pending' },
    paymentUrl: { type: String, default: '' },
    bookingId: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    paystackStatus: { type: String, default: '' },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
