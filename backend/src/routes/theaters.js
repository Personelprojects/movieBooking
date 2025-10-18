import express from 'express';
import Theater from '../models/Theater.js';
import { authenticateToken } from '../middleware/auth.js';
import { authorizeAdmin } from '../middleware/admin.js';

const router = express.Router();

// GET /theaters - List theaters with filters
router.get('/', async (req, res) => {
  try {
    const { city, lat, lng, radius = 50000, page = 1, limit = 10 } = req.query;

    const filter = { isActive: true };

    // City filter
    if (city) {
      filter['address.city'] = { $regex: city, $options: 'i' };
    }

    let theaters = [];
    let total = 0;

    // If geolocation filter is provided, use geospatial query
    if (lat && lng) {
      const coords = [parseFloat(lng), parseFloat(lat)];
      
      // Geospatial query with aggregation for near theaters
      const geoPipeline = [
        { $match: { 
            isActive: true,
            ...(city && { 'address.city': { $regex: city, $options: 'i' } })
          }
        },
        {
          $geoNear: {
            near: { type: 'Point', coordinates: coords },
            distanceField: 'distance',
            maxDistance: parseInt(radius),
            spherical: true,
            query: filter
          }
        },
        {
          $project: {
            name: 1,
            address: 1,
            contact: 1,
            auditoriums: { $size: '$auditoriums' },
            totalCapacity: { $sum: '$auditoriums.capacity' },
            location: {
              type: '$location.type',
              coordinates: '$location.coordinates'
            },
            distance: 1
          }
        },
        { $skip: (page - 1) * limit },
        { $limit: parseInt(limit) },
        { $sort: { distance: 1 } } // Sort by distance after geoNear
      ];

      theaters = await Theater.aggregate(geoPipeline);
      
      // Count total matching theaters within radius
      const countPipeline = [
        {
          $geoNear: {
            near: { type: 'Point', coordinates: coords },
            distanceField: 'distance',
            maxDistance: parseInt(radius),
            spherical: true,
            query: filter,
            num: 10000 // Limit for count
          }
        },
        { $count: 'total' }
      ];
      
      const countResult = await Theater.aggregate(countPipeline);
      total = countResult[0]?.total || 0;

    } else {
      // Regular query without geolocation
      total = await Theater.countDocuments(filter);
      
      theaters = await Theater.find(filter)
        .select('name address contact auditoriums location')
        .limit(parseInt(limit))
        .skip((page - 1) * limit)
        .lean();
    }

    res.json({
      theaters,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total,
        ...(lat && lng && { radius: parseInt(radius) })
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /theaters/:theaterId - Theater details
router.get('/:theaterId', async (req, res) => {
  try {
    const theater = await Theater.findById(req.params.theaterId)
      .select('-__v')
      .lean();

    if (!theater || !theater.isActive) {
      return res.status(404).json({ error: 'Theater not found' });
    }

    res.json(theater);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /theaters - Create theater (Admin)
router.post('/', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const theaterData = req.body;
    
    // Ensure coordinates are [lng, lat]
    if (theaterData.location?.coordinates) {
      const [lng, lat] = theaterData.location.coordinates;
      theaterData.location.coordinates = [parseFloat(lng), parseFloat(lat)];
    }

    const theater = new Theater(theaterData);
    await theater.save();
    
    res.status(201).json(theater);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});


// PUT /theaters/:theaterId - Update theater (Admin)
router.put('/:theaterId', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const theaterData = req.body;
    
    // Update coordinates if provided
    if (theaterData.location?.coordinates) {
      const [lng, lat] = theaterData.location.coordinates;
      theaterData.location.coordinates = [parseFloat(lng), parseFloat(lat)];
    }

    const theater = await Theater.findByIdAndUpdate(
      req.params.theaterId,
      theaterData,
      { new: true, runValidators: true }
    ).select('-__v');

    if (!theater) {
      return res.status(404).json({ error: 'Theater not found' });
    }

    res.json(theater);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;