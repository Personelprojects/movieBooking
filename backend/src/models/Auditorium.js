import mongoose from 'mongoose';

const seatTypeSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['regular', 'premium', 'vip', 'recliner']
  },
  priceMultiplier: {
    type: Number,
    required: true,
    min: [1, 'Price multiplier must be at least 1']
  },
  totalSeats: {
    type: Number,
    required: true,
    min: [1, 'Must have at least 1 seat']
  }
});

const seatSchema = new mongoose.Schema({
  seatNumber: {
    type: String,
    required: true,
    unique: true
  },
  row: String,
  type: {
    type: String,
    enum: ['regular', 'premium', 'vip', 'recliner'],
    required: true
  },
  status: {
    type: String,
    enum: ['available', 'booked', 'reserved', 'maintenance'],
    default: 'available'
  }
});

const auditoriumSchema = new mongoose.Schema({
  theaterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Theater',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Auditorium name required'],
    enum: ['Regular', 'Premium', 'IMAX', '3D', 'Dolby']
  },
  capacity: {
    type: Number,
    required: [true, 'Capacity required'],
    min: [1, 'Capacity must be positive']
  },
  layout: {
    type: String,
    enum: ['2D', '3D', 'IMAX'],
    default: '2D'
  },
  seatTypes: [seatTypeSchema],
  seats: [seatSchema],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

auditoriumSchema.index({ theaterId: 1 });
const Auditorium = mongoose.model('Auditorium', auditoriumSchema);
export default Auditorium;