import mongoose from 'mongoose';

const auditoriumSchema = new mongoose.Schema({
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
  }
});

const theaterSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Theater name required'],
    trim: true
  },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: String,
    zipCode: String,
    country: { type: String, default: 'India' }
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [lng, lat]
      required: true
    }
  },
  contact: {
    phone: {
      type: String,
      required: [true, 'Phone required']
    },
    email: String
  },
  auditoriums: [auditoriumSchema],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Create geospatial index
theaterSchema.index({ location: '2dsphere' });

const Theater = mongoose.model('Theater', theaterSchema);
export default Theater;