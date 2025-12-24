# Real-Time One-to-One Chat Backend

A real-time chat backend built with Node.js, Socket.IO, Express, and MySQL featuring JWT authentication, message persistence, and user presence tracking.

## Features

- ✅ JWT-based socket authentication
- ✅ Real-time one-to-one messaging
- ✅ Online/offline user status tracking
- ✅ Message persistence in MySQL database
- ✅ Chat history retrieval
- ✅ Typing indicators
- ✅ Message delivery status

## Tech Stack

- **Backend Framework**: Node.js with Express
- **WebSocket Library**: Socket.IO
- **Database**: MySQL
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  is_online BOOLEAN DEFAULT FALSE,
  last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Messages Table
```sql
CREATE TABLE messages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  sender_id INT NOT NULL,
  receiver_id INT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sender_id) REFERENCES users(id),
  FOREIGN KEY (receiver_id) REFERENCES users(id),
  INDEX idx_sender_receiver (sender_id, receiver_id),
  INDEX idx_created_at (created_at)
);
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

### Steps

1. **Clone the repository**
```bash
git clone <repository-url>
cd realtime-chat-backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure MySQL Database**
- Create a MySQL database named `chat_db`
- Update `.env` file with your MySQL credentials

4. **Create `.env` file**
```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=chat_db
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
```

5. **Initialize Database**
```bash
npm run init-db
```

6. **Start the server**
```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

## API Endpoints

### Authentication

#### Register User
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "securePassword123"
}

Response: {
  "message": "User registered successfully",
  "userId": 1
}
```

#### Login User
```
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securePassword123"
}

Response: {
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com"
  }
}
```

### Messages

#### Get Chat History
```
GET /api/messages/:userId
Headers: Authorization: Bearer <token>

Response: {
  "messages": [
    {
      "id": 1,
      "sender_id": 1,
      "receiver_id": 2,
      "message": "Hello!",
      "is_read": false,
      "created_at": "2025-12-24T10:30:00.000Z"
    }
  ]
}
```

#### Get Online Users
```
GET /api/users/online
Headers: Authorization: Bearer <token>

Response: {
  "users": [
    {
      "id": 2,
      "username": "jane_doe",
      "is_online": true
    }
  ]
}
```

## Socket Events

### Client → Server Events

#### 1. Connect with Authentication
```javascript
const socket = io('http://localhost:3000', {
  auth: {
    token: 'your_jwt_token_here'
  }
});
```

#### 2. Send Private Message
```javascript
socket.emit('private_message', {
  receiverId: 2,
  message: 'Hello, how are you?'
});
```

#### 3. Typing Indicator
```javascript
socket.emit('typing', {
  receiverId: 2,
  isTyping: true
});
```

#### 4. Mark Messages as Read
```javascript
socket.emit('mark_read', {
  senderId: 2
});
```

### Server → Client Events

#### 1. Connection Success
```javascript
socket.on('authenticated', (data) => {
  console.log('Connected:', data);
  // { userId: 1, username: 'john_doe' }
});
```

#### 2. Receive Private Message
```javascript
socket.on('private_message', (data) => {
  console.log('New message:', data);
  /* {
    id: 1,
    senderId: 2,
    senderUsername: 'jane_doe',
    message: 'Hello!',
    timestamp: '2025-12-24T10:30:00.000Z'
  } */
});
```

#### 3. User Status Change
```javascript
socket.on('user_status', (data) => {
  console.log('User status:', data);
  // { userId: 2, username: 'jane_doe', isOnline: true }
});
```

#### 4. Typing Indicator
```javascript
socket.on('user_typing', (data) => {
  console.log('User typing:', data);
  // { userId: 2, username: 'jane_doe', isTyping: true }
});
```

#### 5. Messages Marked as Read
```javascript
socket.on('messages_read', (data) => {
  console.log('Messages read:', data);
  // { userId: 2, count: 5 }
});
```

#### 6. Error Handling
```javascript
socket.on('error', (error) => {
  console.error('Socket error:', error);
  // { message: 'Authentication failed' }
});
```

## Project Structure

```
realtime-chat-backend/
├── src/
│   ├── config/
│   │   └── database.js       # MySQL connection configuration
│   ├── middleware/
│   │   └── auth.js           # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js           # Authentication routes
│   │   ├── messages.js       # Message routes
│   │   └── users.js          # User routes
│   ├── socket/
│   │   └── socketHandler.js  # Socket.IO event handlers
│   └── server.js             # Main application entry point
├── scripts/
│   └── initDb.js             # Database initialization script
├── .env                       # Environment variables
├── .gitignore
├── package.json
└── README.md
```

## Testing the Application

### Using Postman or cURL

1. **Register two users**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","email":"alice@example.com","password":"password123"}'

curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"bob","email":"bob@example.com","password":"password123"}'
```

2. **Login and get tokens**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"password123"}'
```

3. **Connect via Socket.IO client** (see client example below)

### Simple Client Test (HTML)

Create a file `test-client.html`:

```html
<!DOCTYPE html>
<html>
<head>
  <title>Chat Test Client</title>
  <script src="https://cdn.socket.io/4.5.4/socket.io.min.js"></script>
</head>
<body>
  <h1>Chat Test</h1>
  <input id="token" placeholder="Enter JWT token" style="width: 400px">
  <button onclick="connect()">Connect</button>
  <br><br>
  <input id="receiverId" placeholder="Receiver ID" type="number">
  <input id="message" placeholder="Message">
  <button onclick="sendMessage()">Send</button>
  <div id="messages"></div>

  <script>
    let socket;
    
    function connect() {
      const token = document.getElementById('token').value;
      socket = io('http://localhost:3000', {
        auth: { token }
      });
      
      socket.on('authenticated', (data) => {
        addMessage('Connected as: ' + data.username);
      });
      
      socket.on('private_message', (data) => {
        addMessage(`${data.senderUsername}: ${data.message}`);
      });
      
      socket.on('user_status', (data) => {
        addMessage(`${data.username} is ${data.isOnline ? 'online' : 'offline'}`);
      });
    }
    
    function sendMessage() {
      const receiverId = parseInt(document.getElementById('receiverId').value);
      const message = document.getElementById('message').value;
      socket.emit('private_message', { receiverId, message });
      addMessage('You: ' + message);
      document.getElementById('message').value = '';
    }
    
    function addMessage(msg) {
      const div = document.createElement('div');
      div.textContent = msg;
      document.getElementById('messages').appendChild(div);
    }
  </script>
</body>
</html>
```

## Security Considerations

- JWT tokens are validated on socket connection
- Passwords are hashed using bcrypt
- SQL injection prevention using parameterized queries
- CORS configuration for production deployment
- Environment variables for sensitive data

## Future Enhancements

- [ ] Group chat support
- [ ] File/image sharing
- [ ] Message encryption
- [ ] Push notifications
- [ ] Read receipts with timestamps
- [ ] Message editing and deletion
- [ ] User blocking functionality

## License

MIT

## Contact

For any queries, reach out to the development team.

---

**Submission for Backend Developer Role - Japam Spiritual Private Limited**