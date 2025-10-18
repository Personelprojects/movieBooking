import express from 'express';
import Auditorium from '../models/Auditorium.js';
import Theater from '../models/Theater.js';
import { authenticateToken } from '../middleware/auth.js';
import { authorizeAdmin } from '../middleware/admin.js';

const router = express.Router();

// GET /theaters/:theaterId/auditoriums - Get all auditoriums for a theater
router.get('/:theaterId/auditoriums', async (req, res) => {
  try {
    const { theaterId } = req.params;
    const { activeOnly = true } = req.query;

    const filter = { theaterId };
    if (activeOnly === 'true') {
      filter.isActive = true;
    }

    const auditoriums = await Auditorium.find(filter)
      .select('-__v')
      .populate('theaterId', 'name address')
      .lean();

    const theater = await Theater.findById(theaterId).select('name isActive');
    if (!theater || !theater.isActive) {
      return res.status(404).json({ error: 'Theater not found' });
    }

    res.json({
      theater: theater.name,
      auditoriums,
      totalCapacity: auditoriums.reduce((sum, aud) => sum + aud.capacity, 0)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /auditoriums/:audId - Auditorium details with seating layout
router.get('/:audId', async (req, res) => {
  try {
    const auditorium = await Auditorium.findById(req.params.audId)
      .populate('theaterId', 'name address')
      .select('-__v');

    if (!auditorium || !auditorium.isActive) {
      return res.status(404).json({ error: 'Auditorium not found' });
    }

    // Group seats by row for layout
    const seatingLayout = auditorium.seats.reduce((layout, seat) => {
      if (!layout[seat.row]) {
        layout[seat.row] = [];
      }
      layout[seat.row].push({
        seatNumber: seat.seatNumber,
        type: seat.type,
        status: seat.status
      });
      return layout;
    }, {});

    res.json({
      ...auditorium.toObject(),
      seatingLayout,
      availableSeats: auditorium.seats.filter(s => s.status === 'available').length,
      seatTypesSummary: auditorium.seats.reduce((summary, seat) => {
        summary[seat.type] = (summary[seat.type] || 0) + 1;
        return summary;
      }, {})
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /theaters/:theaterId/auditoriums - Create auditorium (Admin)
router.post('/:theaterId/auditoriums', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { theaterId } = req.params;
    const auditoriumData = {
      ...req.body,
      theaterId
    };

    // Validate theater exists
    const theater = await Theater.findById(theaterId);
    if (!theater || !theater.isActive) {
      return res.status(404).json({ error: 'Theater not found' });
    }

    // Generate seats based on seatTypes if seats not provided
    if (!auditoriumData.seats?.length && auditoriumData.seatTypes?.length) {
      auditoriumData.seats = generateSeats(auditoriumData);
    }

    const auditorium = new Auditorium(auditoriumData);
    await auditorium.save();

    res.status(201).json(auditorium);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /auditoriums/:audId - Update auditorium (Admin)
router.put('/:audId', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const updates = req.body;
    
    // If updating seats, validate structure
    if (updates.seats) {
      updates.seats.forEach(seat => {
        if (!seat.seatNumber || !seat.type || !seat.status) {
          throw new Error('Each seat must have seatNumber, type, and status');
        }
      });
    }

    const auditorium = await Auditorium.findByIdAndUpdate(
      req.params.audId,
      updates,
      { new: true, runValidators: true }
    ).populate('theaterId', 'name');

    if (!auditorium) {
      return res.status(404).json({ error: 'Auditorium not found' });
    }

    res.json(auditorium);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Helper function to generate seats
function generateSeats(auditoriumData) {
  const seats = [];
  let seatNumber = 1;
  
  auditoriumData.seatTypes.forEach(seatType => {
    for (let i = 0; i < seatType.totalSeats; i++) {
      const row = String.fromCharCode(65 + Math.floor(i / 10)); // A, B, C...
      seats.push({
        seatNumber: `${row}${String(seatNumber).padStart(2, '0')}`,
        row: row,
        type: seatType.type,
        status: 'available'
      });
      seatNumber++;
    }
  });
  
  return seats;
}

export default router;