const { validationResult } = require('express-validator');
const Message = require('../models/Message');
// const User = require('../models/User');

/**
 * Send a new message
 * @route POST /api/messages
 */
exports.sendMessage = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { content, room } = req.body;
    
    // Create new message
    const message = new Message({
      sender: req.user.id,
      content,
      room
    });
    
    await message.save();
    
    // Populate sender information for immediate response
    await message.populate('sender', 'username avatar');
    
    res.status(201).json(message);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get messages for a specific room
 * @route GET /api/messages/:roomId
 */
exports.getMessages = async (req, res) => {
  try {
    const roomId = req.params.roomId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;
    
    // Get messages for the room, sorted by creation time
    const messages = await Message.find({ room: roomId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('sender', 'username avatar')
      .exec();
    
    // Get total count for pagination
    const total = await Message.countDocuments({ room: roomId });
    
    // Mark messages as read by current user
    await Message.updateMany(
      { 
        room: roomId,
        read: false,
        sender: { $ne: req.user.id },
        readBy: { $ne: req.user.id }
      },
      { 
        $set: { read: true },
        $push: { readBy: req.user.id }
      }
    );
    
    res.json({
      messages: messages.reverse(), // Reverse to get oldest first
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Mark message as read
 * @route PUT /api/messages/:messageId/read
 */
exports.markAsRead = async (req, res) => {
  try {
    const messageId = req.params.messageId;
    
    const message = await Message.findById(messageId);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    // Check if user has already read the message
    if (message.readBy.includes(req.user.id)) {
      return res.status(400).json({ message: 'Message already marked as read by this user' });
    }
    
    // Mark as read by this user
    message.readBy.push(req.user.id);
    
    // If all recipients have read the message, mark it as read
    message.read = true;
    
    await message.save();
    
    res.json({ message: 'Message marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
