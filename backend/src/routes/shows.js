import express from 'express';
import Show from '../models/Show.js';
import Movie from '../models/Movie.js';
import Theater from '../models/Theater.js';
import Auditorium from '../models/Auditorium.js';
import { authenticateToken } from '../middleware/auth.js';
import { authorizeAdmin } from '../middleware/admin.js';

const router = express.Router();

// GET /shows - List shows with filters
router.get('/', async (req, res) => {
  try {
    const { movieId, theaterId, auditoriumId, date, from, to, page = 1, limit = 20 } = req.query;

    const filter = { isActive: true, status: { $ne: 'cancelled' } };

    // Movie filter
    if (movieId) filter.movieId = movieId;

    // Theater filter
    if (theaterId) filter.theaterId = theaterId;

    // Auditorium filter
    if (auditoriumId) filter.auditoriumId = auditoriumId;

    // Date filters
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      filter.showDate = { $gte: startOfDay, $lte: endOfDay };
    }

    if (from) {
      filter.showDate = { ...filter.showDate, $gte: new Date(from) };
    }

    if (to) {
      const endDate = new Date(to);
      endDate.setHours(23, 59, 59, 999);
      filter.showDate = { ...filter.showDate, $lte: endDate };
    }

    const shows = await Show.find(filter)
      .populate('movieId', 'title poster genre status')
      .populate('theaterId', 'name address')
      .populate('auditoriumId', 'name capacity')
      .select('-__v')
      .sort({ showDate: -1, startTime: 1 })
      .limit(parseInt(limit))
      .skip((page - 1) * limit)
      .lean();

    const total = await Show.countDocuments(filter);

    res.json({
      shows,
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

// GET /shows/:showId - Show details
router.get('/:showId', async (req, res) => {
  try {
    const show = await Show.findById(req.params.showId)
      .populate('movieId', 'title description genre duration poster rating')
      .populate('theaterId', 'name address contact')
      .populate('auditoriumId', 'name capacity seatTypes')
      .select('-__v');

    if (!show || !show.isActive) {
      return res.status(404).json({ error: 'Show not found' });
    }

    res.json(show);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /shows - Schedule show (Admin)
router.post('/', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { movieId, theaterId, auditoriumId, showDate, startTime, endTime, priceTiers } = req.body;

    // Validate references
    const movie = await Movie.findById(movieId);
    if (!movie || !movie.isPublished) {
      return res.status(400).json({ error: 'Invalid or unpublished movie' });
    }

    const theater = await Theater.findById(theaterId);
    if (!theater || !theater.isActive) {
      return res.status(400).json({ error: 'Invalid theater' });
    }

    const auditorium = await Auditorium.findById(auditoriumId);
    if (!auditorium || !auditorium.isActive) {
      return res.status(400).json({ error: 'Invalid auditorium' });
    }

    // Check for conflicts
    const conflict = await Show.findOne({
      auditoriumId,
      showDate,
      startTime: { $lt: calculateEndTime(startTime, movie.duration) },
      endTime: { $gt: startTime },
      isActive: true,
      status: { $ne: 'completed' }
    });

    if (conflict) {
      return res.status(400).json({ error: 'Time conflict with existing show' });
    }

    const show = new Show({
      movieId,
      theaterId,
      auditoriumId,
      showDate: new Date(showDate),
      startTime,
      endTime,
      priceTiers,
      totalSeats: auditorium.capacity,
      availableSeats: auditorium.capacity
    });

    await show.save();
    res.status(201).json(show);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /shows/:showId - Update show (Admin)
router.put('/:showId', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const updates = req.body;
    const show = await Show.findByIdAndUpdate(
      req.params.showId,
      updates,
      { new: true, runValidators: true }
    ).populate('movieId', 'title')
     .populate('theaterId', 'name')
     .populate('auditoriumId', 'name');

    if (!show) {
      return res.status(404).json({ error: 'Show not found' });
    }

    res.json(show);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /shows/:showId - Cancel show (Admin)
router.delete('/:showId', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const show = await Show.findByIdAndUpdate(
      req.params.showId,
      { status: 'cancelled', isActive: false },
      { new: true }
    );

    if (!show) {
      return res.status(404).json({ error: 'Show not found' });
    }

    res.json({ message: 'Show cancelled successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper function
function calculateEndTime(startTime, durationMinutes) {
  const [hours, minutes] = startTime.split(':').map(Number);
  const endMinutes = hours * 60 + minutes + durationMinutes;
  const endHours = Math.floor(endMinutes / 60);
  const endMins = endMinutes % 60;
  return `${endHours % 24}:${endMins.toString().padStart(2, '0')}`;
}

export default router;