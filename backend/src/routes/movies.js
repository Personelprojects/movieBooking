import express from 'express';
import Movie from '../models/Movie.js';
import { authenticateToken } from '../middleware/auth.js';
import { authorizeAdmin } from '../middleware/admin.js';

const router = express.Router();

// GET /movies - List movies with filters
router.get('/', async (req, res) => {
  try {
    const {
      q,
      genre,
      status,
      page = 1,
      limit = 10,
      sort = 'releaseDate'
    } = req.query;

    const filter = {
      isPublished: true
    };

    // Search query
    if (q) {
      filter.$text = { $search: q };
    }

    // Genre filter
    if (genre) {
      filter.genre = genre;
    }

    // Status filter
    if (status) {
      filter.status = status;
    }

    const sortOptions = {
      title: { title: 1 },
      rating: { rating: -1 },
      releaseDate: { releaseDate: -1 }
    };

    const movies = await Movie.find(filter)
      .select('-__v')
      .sort(sortOptions[sort] || { releaseDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await Movie.countDocuments(filter);

    res.json({
      movies,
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

// GET /movies/:movieId - Movie details
router.get('/:movieId', async (req, res) => {
  try {
    const movie = await Movie.findOne({
      _id: req.params.movieId,
      isPublished: true
    }).select('-__v');

    if (!movie) {
      return res.status(404).json({ error: 'Movie not found' });
    }

    res.json(movie);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /movies - Create movie (Admin)
router.post('/', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const movie = new Movie(req.body);
    await movie.save();
    res.status(201).json(movie);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /movies/:movieId - Update movie (Admin)
router.put('/:movieId', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const movie = await Movie.findByIdAndUpdate(
      req.params.movieId,
      req.body,
      { new: true, runValidators: true }
    ).select('-__v');

    if (!movie) {
      return res.status(404).json({ error: 'Movie not found' });
    }

    res.json(movie);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /movies/:movieId - Delete movie (Admin)
router.delete('/:movieId', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const movie = await Movie.findByIdAndDelete(req.params.movieId);
    
    if (!movie) {
      return res.status(404).json({ error: 'Movie not found' });
    }

    res.json({ message: 'Movie deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;