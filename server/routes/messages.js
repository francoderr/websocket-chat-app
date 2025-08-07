const express = require('express');
const { check } = require('express-validator');
const messageController = require('../controllers/messageController');
const auth = require('../middleware/auth');

const router = express.Router();

// Apply auth middleware to all message routes
router.use(auth);

// Send a new message
// POST /api/messages
router.post(
  '/',
  [
    check('content', 'Message content is required').notEmpty().trim(),
    check('room', 'Room ID is required').notEmpty()
  ],
  messageController.sendMessage
);

// Get messages for a specific room
// GET /api/messages/:roomId
router.get('/:roomId', messageController.getMessages);

// Mark message as read
// PUT /api/messages/:messageId/read
router.put('/:messageId/read', messageController.markAsRead);

module.exports = router;
