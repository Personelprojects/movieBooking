import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema({
  seatNumber: {
    type: String,
    required: true
  },
  seatType: {
    type: String,
    enum: ['regular', 'premium', 'vip', 'recliner'],
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative']
  },
  status: {
    type: String,
    enum: ['confirmed', 'cancelled', 'refunded'],
    default: 'confirmed'
  }
});

const paymentSchema = new mongoose.Schema({
  method: {
    type: String,
    enum: ['card', 'upi', 'wallet', 'cash'],
    required: true
  },
  transactionId: String,
  amount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'success', 'failed', 'refunded'],
    default: 'pending'
  },
  gateway: String, // razorpay, stripe, etc.
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const bookingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  showId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Show',
    required: true
  },
  tickets: [ticketSchema],
  totalAmount: {
    type: Number,
    required: true,
    min: [0, 'Total amount cannot be negative']
  },
  payment: paymentSchema,
  bookingId: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['confirmed', 'cancelled', 'refunded'],
    default: 'confirmed'
  },
  cancellationReason: String,
  refundStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'processed'],
    default: null
  }
}, {
  timestamps: true
});

bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ showId: 1, createdAt: -1 });
bookingSchema.index({ bookingId: 1 }, { unique: true });

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;