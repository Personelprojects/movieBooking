import mongoose from 'mongoose';

const priceTierSchema = new mongoose.Schema({
  seatType: {
    type: String,
    enum: ['regular', 'premium', 'vip', 'recliner'],
    required: true
  },
  basePrice: {
    type: Number,
    required: [true, 'Base price required'],
    min: [0, 'Price cannot be negative']
  }
});

const showSchema = new mongoose.Schema({
  movieId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Movie',
    required: [true, 'Movie ID required']
  },
  theaterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Theater',
    required: [true, 'Theater ID required']
  },
  auditoriumId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Auditorium',
    required: [true, 'Auditorium ID required']
  },
  showDate: {
    type: Date,
    required: [true, 'Show date required']
  },
  startTime: {
    type: String,
    required: [true, 'Start time required (HH:MM)'],
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format']
  },
  endTime: {
    type: String,
    required: [true, 'End time required (HH:MM)']
  },
  priceTiers: [priceTierSchema],
  totalSeats: {
    type: Number,
    default: 0
  },
  availableSeats: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ['scheduled', 'ongoing', 'completed', 'cancelled'],
    default: 'scheduled'
  }
}, {
  timestamps: true
});

showSchema.index({ movieId: 1, showDate: 1 });
showSchema.index({ theaterId: 1, showDate: 1 });
showSchema.index({ auditoriumId: 1, showDate: 1 });
showSchema.index({ showDate: 1, startTime: 1 });

const Show = mongoose.model('Show', showSchema);
export default Show;