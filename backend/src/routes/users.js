import express from 'express';
import User from '../models/User.js';
import { authenticateToken } from '../middleware/auth.js';
import { authorizeAdmin, checkUserExists } from '../middleware/admin.js';

const router = express.Router();

// GET /users/me - Get current user profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -refreshToken');
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /users/me - Update current user profile
router.put('/me', authenticateToken, async (req, res) => {
  try {
    const updates = req.body;
    const allowedUpdates = ['name', 'phone', 'email'];
    const actualUpdates = Object.keys(updates).filter(key => allowedUpdates.includes(key));

    if (actualUpdates.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    // Check if email is already taken (if updating email)
    if (updates.email && updates.email !== req.user.email) {
      const existingUser = await User.findOne({ email: updates.email });
      if (existingUser) {
        return res.status(400).json({ error: 'Email already in use' });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password -refreshToken');

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /users/:id - Admin view of a user
router.get('/:id', authenticateToken, authorizeAdmin, checkUserExists, async (req, res) => {
  // Include sensitive info for admin
  const fullUser = await User.findById(req.params.id);
  const { password, ...userWithoutPassword } = fullUser.toObject();
  
  res.json({
    ...userWithoutPassword,
    // Admin can see additional info
    isActive: fullUser.isActive,
    createdAt: fullUser.createdAt,
    updatedAt: fullUser.updatedAt,
    lastLogin: fullUser.lastLogin || null
  });
});

export default router;