import express from 'express';
import Booking from '../models/Booking.js';
import Show from '../models/Show.js';
import SeatLock from '../models/SeatLock.js';
import Auditorium from '../models/Auditorium.js';
import crypto from 'crypto';
import { authenticateToken } from '../middleware/auth.js';
import { authorizeAdmin } from '../middleware/admin.js';

const router = express.Router();

// POST /bookings - Create booking
// POST /bookings - Create booking (No transactions)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { showId, seats, lockId, paymentMethod, userDetails } = req.body;
    const userId = req.user._id;

    // Verify seat lock (atomic check)
    const seatLock = await SeatLock.findOne({
      lockId,
      userId,
      status: 'active',
      expiresAt: { $gt: new Date() },
      seats: { $all: seats }
    });
    console.log(seatLock);
    if (seatLock !== null) {
      return res.status(400).json({ error: 'Invalid or expired seat lock' });
    }

    // Verify show
    const show = await Show.findById(showId).populate('auditoriumId');
    if (!show || !show.isActive) {
      return res.status(404).json({ error: 'Show not found' });
    }

    // Validate seats and calculate prices
    const auditorium = show.auditoriumId;
    const validTickets = [];
    let totalAmount = 0;

    for (const seatNumber of seats) {
      const seat = auditorium.seats.find(s => s.seatNumber === seatNumber);
      if (!seat || seat.status !== 'available') {
        throw new Error(`Seat ${seatNumber} not available`);
      }

      const priceTier = show.priceTiers.find(t => t.seatType === seat.type);
      const price = priceTier ? priceTier.basePrice : 0;

      validTickets.push({
        seatNumber,
        seatType: seat.type,
        price
      });

      totalAmount += price;
    }

    // Generate unique booking ID
    const bookingId = `BK${Date.now()}${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    // **Step 1**: Create booking first
    const booking = new Booking({
      userId,
      showId,
      tickets: validTickets,
      totalAmount,
      payment: {
        method: paymentMethod,
        amount: totalAmount,
        status: 'success' // Mock payment
      },
      bookingId
    });
    await booking.save();

    // **Step 2**: Atomically release lock and update seats (separate operations)
    const lockUpdate = await SeatLock.findOneAndUpdate(
      { lockId, status: 'active' },
      { status: 'released' },
      { new: true }
    );

    if (lockUpdate !== null) {
      // Rollback booking if lock release failed
      await Booking.findByIdAndDelete(booking._id);
      return res.status(400).json({ error: 'Failed to release seat lock' });
    }

    // **Step 3**: Update auditorium seats to booked (atomic per seat)
    for (const seatNumber of seats) {
      await Auditorium.updateOne(
        { 
          _id: show.auditoriumId,
          'seats.seatNumber': seatNumber,
          'seats.status': 'available'
        },
        { 
          $set: { 'seats.$.status': 'booked' }
        }
      );
    }

    // **Step 4**: Update show available seats
    await Show.findByIdAndUpdate(showId, { 
      $inc: { availableSeats: -seats.length } 
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate('showId', 'movieId startTime auditoriumId')
      .lean();

    res.status(201).json({
      bookingId: booking.bookingId,
      tickets: populatedBooking.tickets,
      totalAmount,
      paymentStatus: 'success',
      qrCode: `https://api.qrserver.com/v1/create-qr-code/?data=${booking.bookingId}&size=200x200`
    });
  } catch (error) {
    // Rollback on error
    try {
      // Release lock if booking failed
      const lock = await SeatLock.findOne({ 
        lockId: req.body.lockId, 
        userId: req.user._id,
        status: 'active' 
      });
      if (lock) {
        await SeatLock.findByIdAndUpdate(lock._id, { status: 'released' });
      }
      
      // Delete partial booking
      const booking = await Booking.findOne({ 
        userId: req.user._id,
        showId: req.body.showId,
        status: 'confirmed',
        createdAt: { $gte: new Date(Date.now() - 60000) } // Last minute
      });
      if (booking) {
        await Booking.findByIdAndDelete(booking._id);
      }
    } catch (rollbackError) {
      console.error('Rollback failed:', rollbackError);
    }
    res.status(400).json({ error: error.message });
  }
});

// GET /bookings/:bookingId - Booking details
router.get('/:bookingId', authenticateToken, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      bookingId: req.params.bookingId,
      $or: [
        { userId: req.user._id },
        { 'userId.role': 'admin' } // Admin can view any
      ]
    })
      .populate('showId', 'movieId theaterId auditoriumId startTime showDate')
      .populate('userId', 'name email phone')
      .lean();

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /users/me/bookings - User bookings
router.get('/me/bookings', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const filter = { userId: req.user._id };

    if (status) {
      filter.status = status;
    }

    const bookings = await Booking.find(filter)
      .populate('showId', 'movieId startTime showDate status')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((page - 1) * limit)
      .lean();

    const total = await Booking.countDocuments(filter);

    res.json({
      bookings,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /bookings/:bookingId/cancel
// POST /bookings/:bookingId/cancel
router.post('/:bookingId/cancel', authenticateToken, async (req, res) => {
  try {
    const { reason } = req.body;
    
    // First, find the booking to validate
    const booking = await Booking.findOne({
      bookingId: req.params.bookingId,
      userId: req.user._id,
      status: 'confirmed'
    }).populate('showId', 'showDate startTime auditoriumId');

    if (!booking) {
      // More specific error message
      const userBooking = await Booking.findOne({ 
        bookingId: req.params.bookingId, 
        userId: req.user._id 
      });
      
      if (!userBooking) {
        return res.status(404).json({ error: 'Booking not found or access denied' });
      }
      
      if (userBooking.status !== 'confirmed') {
        return res.status(400).json({ error: 'Booking is not confirmed or already cancelled' });
      }
      
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Check cancellation policy (e.g., 2 hours before show)
    const showDateTime = new Date(`${booking.showId.showDate.toISOString().split('T')[0]}T${booking.showId.startTime}:00`);
    const now = new Date();
    const hoursDiff = (showDateTime - now) / (1000 * 60 * 60);

    if (hoursDiff < 2) {
      return res.status(400).json({ 
        error: `Cannot cancel within 2 hours of show time. Show starts in ${Math.round(hoursDiff)} hours` 
      });
    }

    // Update booking status
    booking.status = 'cancelled';
    booking.cancellationReason = reason;
    await booking.save();

    // **FIX**: Check if showId is populated and has auditoriumId
    if (!booking.showId || !booking.showId.auditoriumId) {
      console.error('Booking missing show or auditorium info:', booking._id);
      return res.status(500).json({ error: 'Invalid booking data' });
    }

    // Update seats back to available
    const auditorium = await Auditorium.findById(booking.showId.auditoriumId);
    if (!auditorium) {
      return res.status(500).json({ error: 'Auditorium not found' });
    }

    let seatsUpdated = 0;
    booking.tickets.forEach(ticket => {
      const seatIndex = auditorium.seats.findIndex(s => s.seatNumber === ticket.seatNumber);
      if (seatIndex !== -1 && auditorium.seats[seatIndex].status === 'booked') {
        auditorium.seats[seatIndex].status = 'available';
        seatsUpdated++;
      }
    });

    if (seatsUpdated > 0) {
      await auditorium.save();
    }

    // Update show available seats
    await Show.findByIdAndUpdate(booking.showId._id, {
      $inc: { availableSeats: booking.tickets.length }
    });

    res.json({ 
      message: 'Booking cancelled successfully',
      seatsRestored: seatsUpdated,
      refundEligible: true 
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(400).json({ error: error.message });
  }
});

// POST /bookings/:bookingId/refund - Request refund (Admin)
router.post('/:bookingId/refund', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      bookingId: req.params.bookingId,
      status: 'cancelled',
      'payment.status': 'success',
      refundStatus: null
    });

    if (!booking) {
      return res.status(400).json({ error: 'Booking not eligible for refund' });
    }

    booking.refundStatus = 'pending';
    booking.payment.status = 'refunded'; // Mock refund
    await booking.save();

    res.json({
      message: 'Refund request created',
      refundAmount: booking.totalAmount,
      refundId: `RF${Date.now()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;