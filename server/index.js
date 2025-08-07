const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
// const path = require('path');

// Import routes
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');

// Import models
const Message = require('./models/Message');

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(express.json());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);

// Default route
app.get('/', (req, res) => {
  res.send('MERN Chat API is running...');
});

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mern-chat')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Track online users
const onlineUsers = new Map();

// Socket.IO connection handler
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);
  
  // User connected event
  socket.on('user_connected', (userData) => {
    // Add user to online users
    if (userData && userData.userId) {
      onlineUsers.set(userData.userId, {
        _id: userData.userId,
        username: userData.username,
        socketId: socket.id
      });
      
      // Broadcast updated online users list
      broadcastOnlineUsers();
    }
  });
  
  // Join a room
  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`User ${socket.id} joined room: ${roomId}`);
  });
  
  // Leave a room
  socket.on('leave_room', (roomId) => {
    socket.leave(roomId);
    console.log(`User ${socket.id} left room: ${roomId}`);
  });
  
  // Handle messages
  socket.on('send_message', async (data) => {
    try {
      // Save message to database
      const newMessage = new Message({
        content: data.content,
        sender: data.sender,
        room: data.room,
        timestamp: data.timestamp || Date.now()
      });
      
      await newMessage.save();
      
      // Send message to all users in the room
      io.to(data.room).emit('receive_message', newMessage);
    } catch (error) {
      console.error('Error saving message:', error);
    }
  });
  
  // Typing indicators
  socket.on('typing', (data) => {
    socket.to(data.room).emit('typing', data);
  });

  socket.on('stop_typing', (data) => {
    socket.to(data.room).emit('stop_typing', data);
  });
  
  // Disconnect
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    
    // Remove user from online users
    for (const [userId, userData] of onlineUsers.entries()) {
      if (userData.socketId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }
    
    // Broadcast updated online users list
    broadcastOnlineUsers();
  });
  
  // Function to broadcast online users
  function broadcastOnlineUsers() {
    io.emit('users_online', Array.from(onlineUsers.values()));
  }
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
