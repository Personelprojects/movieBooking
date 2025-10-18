// import mongoose from 'mongoose';

// const seatLockSchema = new mongoose.Schema({
//   showId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'Show',
//     required: true
//   },
//   userId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true
//   },
//   seats: [{
//     type: String,
//     required: true
//   }],
//   lockId: {
//     type: String,
//     required: true
//   },
//   expiresAt: {
//     type: Date,
//     required: true,
//     index: { expires: 'single' } // Auto-expire locks
//   },
//   status: {
//     type: String,
//     enum: ['active', 'expired', 'released'],
//     default: 'active'
//   }
// }, {
//   timestamps: true
// });

// seatLockSchema.index({ showId: 1, userId: 1, expiresAt: 1 });
// seatLockSchema.index({ lockId: 1 },{unique: true});

// const SeatLock = mongoose.model('SeatLock', seatLockSchema);
// export default SeatLock;

import mongoose from 'mongoose';

const seatLockSchema = new mongoose.Schema({
  showId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Show',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  seats: [{
    type: String,
    required: true
  }],
  lockId: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 'single' } // Auto-expire locks
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'released'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Indexes
seatLockSchema.index({ lockId: 1 }, { unique: true });
seatLockSchema.index({ showId: 1, userId: 1, expiresAt: 1 });

const SeatLock = mongoose.model('SeatLock', seatLockSchema);
export default SeatLock;
