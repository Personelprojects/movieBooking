import User from '../models/User.js';

export const authorizeAdmin = async (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

export const checkUserExists = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    req.targetUser = user;
    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export default { authorizeAdmin, checkUserExists };