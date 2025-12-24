const db = require('../config/database');
const { authenticateSocketToken } = require('../middleware/auth');

// Store socket connections: userId -> socketId
const userSockets = new Map();

module.exports = (io) => {
  // Middleware for socket authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication token required'));
    }

    const auth = authenticateSocketToken(token);

    if (!auth.valid) {
      return next(new Error('Invalid authentication token'));
    }

    socket.userId = auth.user.id;
    socket.username = auth.user.username;
    next();
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    const username = socket.username;

    console.log(`User connected: ${username} (ID: ${userId})`);

    // Store socket connection
    userSockets.set(userId, socket.id);

    // Update user status to online
    try {
      await db.query(
        'UPDATE users SET is_online = TRUE, last_seen = CURRENT_TIMESTAMP WHERE id = ?',
        [userId]
      );

      // Notify all users about online status
      io.emit('user_status', {
        userId,
        username,
        isOnline: true
      });

      // Send authentication success
      socket.emit('authenticated', {
        userId,
        username
      });
    } catch (error) {
      console.error('Error updating user status:', error);
    }

    // Handle private messages
    socket.on('private_message', async (data) => {
      try {
        const { receiverId, message } = data;

        if (!receiverId || !message) {
          socket.emit('error', { message: 'Receiver ID and message are required' });
          return;
        }

        // Save message to database
        const [result] = await db.query(
          'INSERT INTO messages (sender_id, receiver_id, message) VALUES (?, ?, ?)',
          [userId, receiverId, message]
        );

        const messageData = {
          id: result.insertId,
          senderId: userId,
          senderUsername: username,
          receiverId,
          message,
          timestamp: new Date().toISOString()
        };

        // Send to receiver if online
        const receiverSocketId = userSockets.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('private_message', messageData);
        }

        // Acknowledge sender
        socket.emit('message_sent', {
          messageId: result.insertId,
          timestamp: messageData.timestamp
        });

        console.log(`Message from ${username} to user ${receiverId}`);
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicator
    socket.on('typing', async (data) => {
      try {
        const { receiverId, isTyping } = data;

        const receiverSocketId = userSockets.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('user_typing', {
            userId,
            username,
            isTyping
          });
        }
      } catch (error) {
        console.error('Error handling typing indicator:', error);
      }
    });

    // Mark messages as read
    socket.on('mark_read', async (data) => {
      try {
        const { senderId } = data;

        // Update messages as read
        const [result] = await db.query(
          'UPDATE messages SET is_read = TRUE WHERE sender_id = ? AND receiver_id = ? AND is_read = FALSE',
          [senderId, userId]
        );

        // Notify sender that messages were read
        const senderSocketId = userSockets.get(senderId);
        if (senderSocketId) {
          io.to(senderSocketId).emit('messages_read', {
            userId,
            count: result.affectedRows
          });
        }

        socket.emit('marked_read', {
          senderId,
          count: result.affectedRows
        });
      } catch (error) {
        console.error('Error marking messages as read:', error);
        socket.emit('error', { message: 'Failed to mark messages as read' });
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${username} (ID: ${userId})`);

      // Remove socket connection
      userSockets.delete(userId);

      // Update user status to offline
      try {
        await db.query(
          'UPDATE users SET is_online = FALSE, last_seen = CURRENT_TIMESTAMP WHERE id = ?',
          [userId]
        );

        // Notify all users about offline status
        io.emit('user_status', {
          userId,
          username,
          isOnline: false
        });
      } catch (error) {
        console.error('Error updating user status on disconnect:', error);
      }
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`Socket error for user ${username}:`, error);
    });
  });
};