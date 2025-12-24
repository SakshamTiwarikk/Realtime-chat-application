const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all users (excluding current user)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const currentUserId = req.user.id;

    const [users] = await db.query(
      'SELECT id, username, email, is_online, last_seen FROM users WHERE id != ?',
      [currentUserId]
    );

    res.json({ users });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get online users
router.get('/online', authenticateToken, async (req, res) => {
  try {
    const currentUserId = req.user.id;

    const [users] = await db.query(
      'SELECT id, username, email FROM users WHERE id != ? AND is_online = TRUE',
      [currentUserId]
    );

    res.json({ users });
  } catch (error) {
    console.error('Error fetching online users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user by ID
router.get('/:userId', authenticateToken, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);

    if (isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    const [users] = await db.query(
      'SELECT id, username, email, is_online, last_seen FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: users[0] });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;