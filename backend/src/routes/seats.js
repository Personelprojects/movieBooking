import express from 'express';
import Show from '../models/Show.js';
import Auditorium from '../models/Auditorium.js';
import SeatLock from '../models/SeatLock.js';
import { authenticateToken } from '../middleware/auth.js';
import { authorizeAdmin } from '../middleware/admin.js';
import crypto from 'crypto';

const router = express.Router();

// GET /shows/:showId/seats - Get seat map with real-time availability
router.get('/:showId/seats', async (req, res) => {
  try {
    const show = await Show.findById(req.params.showId)
      .populate('auditoriumId', 'seats seatTypes')
      .lean();

    if (!show || !show.isActive) {
      return res.status(404).json({ error: 'Show not found' });
    }

    const auditorium = show.auditoriumId;

    // Get active locks for this show
    const activeLocks = await SeatLock.find({
      showId: show._id,
      status: 'active',
      expiresAt: { $gt: new Date() }
    }).lean();

    // Get locked seats
    const lockedSeats = new Set();
    activeLocks.forEach(lock => lock.seats.forEach(seat => lockedSeats.add(seat)));

    // Process seats with status
    const seatMap = auditorium.seats.map(seat => {
      const status = lockedSeats.has(seat.seatNumber) ? 'locked' : seat.status;
      return {
        seatNumber: seat.seatNumber,
        row: seat.row,
        type: seat.type,
        status,
        price: calculatePrice(seat.type, show.priceTiers)
      };
    });

    // Group by rows for frontend rendering
    const groupedSeats = seatMap.reduce((layout, seat) => {
      if (!layout[seat.row]) layout[seat.row] = [];
      layout[seat.row].push(seat);
      return layout;
    }, {});

    res.json({
      showId: show._id,
      auditorium: {
        name: auditorium.name,
        capacity: auditorium.capacity
      },
      seatMap: groupedSeats,
      availableSeats: seatMap.filter(s => s.status === 'available').length,
      seatTypes: auditorium.seatTypes
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /shows/:showId/lock - Lock seats temporarily (Auth)
router.post('/:showId/lock', authenticateToken, async (req, res) => {
  try {
    const { seats, holdForSeconds = 300 } = req.body;
    const showId = req.params.showId;
    const userId = req.user._id;
    const lockId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + holdForSeconds * 1000);

    // Verify show exists and is active
    const show = await Show.findById(showId);
    if (!show || !show.isActive) {
      return res.status(404).json({ error: 'Show not found or inactive' });
    }

    // Check if seats belong to this show's auditorium
    const auditorium = await Auditorium.findById(show.auditoriumId);
    const validSeats = auditorium.seats
      .filter(s => seats.includes(s.seatNumber) && s.status === 'available')
      .map(s => s.seatNumber);

    if (validSeats.length !== seats.length) {
      return res.status(400).json({ 
        error: `Invalid seats: ${seats.filter(s => !validSeats.includes(s)).join(', ')}` 
      });
    }

    // Check for existing locks by same user
    const existingLock = await SeatLock.findOne({
      showId,
      userId,
      status: 'active',
      expiresAt: { $gt: new Date() }
    });

    if (existingLock) {
      return res.status(400).json({ error: 'User already has active lock for this show' });
    }

    // **FIX**: Check if seats are already locked by others (separate query)
    const conflictingLocks = await SeatLock.find({
      showId,
      status: 'active',
      expiresAt: { $gt: new Date() },
      seats: { $in: seats }
    });

    const lockedSeats = new Set();
    conflictingLocks.forEach(lock => lock.seats.forEach(seat => lockedSeats.add(seat)));

    const unavailableSeats = seats.filter(seat => lockedSeats.has(seat));
    
    if (unavailableSeats.length > 0) {
      return res.status(400).json({ 
        error: `Seats already locked: ${unavailableSeats.join(', ')}` 
      });
    }

    // **FIX**: Use simple insert with unique constraint on seats + showId combination
    const seatLock = new SeatLock({
      showId,
      userId,
      seats: seats.sort(), // Sort for consistent duplicate checking
      lockId,
      expiresAt,
      status: 'active'
    });
    console.log("Upserting seat lock with seats:", seats);

    // Use upsert with unique index to prevent duplicate seat locks
    await SeatLock.findOneAndUpdate(
  { showId, userId, status: 'active' }, // No seats in query
  {
    $setOnInsert: {
      lockId,
      seats: seats.sort(),
      expiresAt,
      status: 'active',
    }
  },
  { upsert: true, new: true }
);

    // Update show available seats count
    await Show.findByIdAndUpdate(showId, { 
      $inc: { availableSeats: -seats.length } 
    });

    res.json({
      lockId,
      seats,
      expiresAt,
      remainingTime: holdForSeconds,
      message: 'Seats locked successfully'
    });
  } catch (error) {
    // Clean up partial lock if error occurs
    if (error.code === 11000) { // Duplicate key error
      return res.status(400).json({ error: 'Seats already locked by another user' });
    }
    res.status(400).json({ error: error.message });
  }
});

// POST /shows/:showId/unlock - Release lock (Auth)
router.post('/:showId/unlock', authenticateToken, async (req, res) => {
  try {
    const { lockId } = req.body;
    const userId = req.user._id;

    const lock = await SeatLock.findOneAndUpdate(
      { lockId, userId, status: 'active', expiresAt: { $gt: new Date() } },
      { status: 'released' },
      { new: true }
    );

    if (!lock) {
      return res.status(400).json({ error: 'Lock not found or expired' });
    }

    // Restore available seats count
    await Show.findByIdAndUpdate(lock.showId, { 
      $inc: { availableSeats: lock.seats.length } 
    });

    res.json({ message: 'Seats unlocked successfully', lockId });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Admin: Clear expired locks (cleanup)
router.delete('/:showId/locks/cleanup', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const result = await SeatLock.deleteMany({
      showId: req.params.showId,
      status: 'active',
      expiresAt: { $lt: new Date() }
    });

    await Show.updateOne(
      { _id: req.params.showId },
      { $inc: { availableSeats: result.deletedCount > 0 ? 0 : 0 } } // Update logic needed
    );

    res.json({ message: `${result.deletedCount} expired locks cleaned` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper function
function calculatePrice(seatType, priceTiers) {
  const tier = priceTiers.find(t => t.seatType === seatType);
  return tier ? tier.basePrice : 0;
}

export default router;