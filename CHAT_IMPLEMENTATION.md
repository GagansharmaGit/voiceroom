# Chat Feature Implementation Guide

## 📁 Files Created

### Backend

1. **`backend/src/models/Chat.ts`** - MongoDB Chat schema
   - Stores all messages for a room
   - Auto-deletes old messages (keeps last 1000)
   - Indexed for efficient queries

2. **`backend/src/routes/chat.ts`** - Chat REST API endpoints
   - `GET /api/chat/:roomId` - Retrieve chat history
   - `DELETE /api/chat/:roomId` - Delete chat for a room
   - `GET /api/chat/:roomId/stats` - Get chat statistics

3. **`backend/src/socket/handlers.ts`** - Updated with chat events
   - `send-message` - Save and broadcast message
   - `system-message` - Send system notifications
   - `typing` - Broadcast typing indicator
   - `stop-typing` - Clear typing indicator

4. **`backend/src/server.ts`** - Updated to include chat routes

### Frontend

1. **`components/Chat/ChatComponent.tsx`** - React chat UI component
   - Real-time message display
   - Typing indicators
   - Message timestamps
   - User avatars
   - Send message button
   - Enter to send functionality

---

## 🔌 Socket.IO Events

### Client → Server

```typescript
// Send a regular message
socket.emit('send-message', {
  roomCode: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
});

// Send a system message (only from backend)
socket.emit('system-message', {
  roomCode: string;
  content: string;
});

// User started typing
socket.emit('typing', {
  roomCode: string;
  userName: string;
});

// User stopped typing
socket.emit('stop-typing', {
  roomCode: string;
  userName: string;
});
```

### Server → Client

```typescript
// New message received (broadcast to all in room)
socket.on('new-message', (message) => {
  // message = {
  //   userId: string;
  //   userName: string;
  //   userAvatar?: string;
  //   content: string;
  //   timestamp: Date;
  //   isSystemMessage: boolean;
  // }
});

// User started typing (broadcast to others in room)
socket.on('user-typing', (data) => {
  // data = { userName: string }
});

// User stopped typing (broadcast to others in room)
socket.on('user-stop-typing', (data) => {
  // data = { userName: string }
});
```

---

## 🎨 Integration with Room Component

Update your `components/Roompage/Room.tsx`:

```tsx
import ChatComponent from '../Chat/ChatComponent';

interface RoomProps {
  // ... existing props
  socket: Socket | null;
  roomCode: string;
  userId: string;
  userName: string;
  userAvatar?: string;
}

export const Room: React.FC<RoomProps> = ({
  socket,
  roomCode,
  userId,
  userName,
  userAvatar,
  // ... other props
}) => {
  return (
    <div className="flex h-screen bg-gray-900">
      {/* Video Grid */}
      <div className="flex-1 flex flex-col gap-4 p-4">
        {/* Your existing video components */}
      </div>

      {/* Chat Sidebar */}
      <div className="w-80 bg-gray-800 border-l border-gray-700">
        <ChatComponent
          socket={socket}
          roomCode={roomCode}
          userId={userId}
          userName={userName}
          userAvatar={userAvatar}
        />
      </div>
    </div>
  );
};
```

---

## 📊 Database Schema

### Chat Collection

```typescript
{
  roomId: string (unique, indexed);        // Room identifier
  messages: [
    {
      userId: string;                      // User who sent message
      userName: string;                    // Display name
      userAvatar?: string;                 // Avatar URL
      content: string;                     // Message text (max 5000 chars)
      timestamp: Date;                     // When message was sent
      isSystemMessage: boolean;            // Is this a system notification?
    }
  ];
  createdAt: Date;                        // When chat was created
  updatedAt: Date;                        // Last updated
}
```

---

## 🚀 API Endpoints

### Get Chat History

```bash
GET /api/chat/{roomId}?limit=50&skip=0

# Response:
{
  "roomId": "abc123",
  "totalMessages": 150,
  "messages": [
    {
      "userId": "user1",
      "userName": "John",
      "userAvatar": "https://...",
      "content": "Hello!",
      "timestamp": "2026-02-23T10:30:00Z",
      "isSystemMessage": false
    }
  ]
}
```

### Get Chat Statistics

```bash
GET /api/chat/{roomId}/stats

# Response:
{
  "roomId": "abc123",
  "totalMessages": 150,
  "userCount": 5,
  "lastMessageTime": "2026-02-23T10:45:00Z"
}
```

### Delete Chat

```bash
DELETE /api/chat/{roomId}

# Response:
{
  "message": "Chat deleted successfully"
}
```

---

## 💡 Features Included

### ✅ Implemented
- [x] Real-time message sending and receiving
- [x] Message persistence in MongoDB
- [x] Typing indicators
- [x] User avatars
- [x] Message timestamps
- [x] System messages
- [x] Auto-scroll to latest message
- [x] Message history retrieval
- [x] Chat statistics

### 🔄 Coming Soon
- [ ] Message search and filtering
- [ ] Emoji support
- [ ] File/image sharing
- [ ] Message reactions
- [ ] Edit and delete messages
- [ ] Pin important messages
- [ ] Threads/replies
- [ ] Chat moderation tools
- [ ] Message encryption

---

## 🧪 Testing the Chat Feature

### 1. Start the Server
```bash
cd backend
npm run dev
```

### 2. Start Frontend
```bash
cd ..
npm run dev
```

### 3. Open Multiple Browser Windows
- Window 1: `http://localhost:3000`
- Window 2: `http://localhost:3000`

### 4. Create a Room
- Click "Create Room" in dashboard
- Copy the room code

### 5. Join from Multiple Windows
- In both windows, paste the room code and join

### 6. Test Chat
- Type messages in chat
- See them appear in both windows
- Watch typing indicators
- Check message timestamps

---

## 🔐 Security Features

- ✅ JWT token verification on all chat endpoints
- ✅ Rate limiting (100 requests per 15 min)
- ✅ Input validation (max 5000 chars per message)
- ✅ XSS protection via React's built-in escaping
- ✅ CORS configured for authorized origins
- ✅ Helmet.js security headers enabled

---

## 📈 Performance Considerations

1. **Message Limit**: Keeps last 1000 messages per room
2. **Pagination**: API supports limit/skip for large histories
3. **Real-time**: Uses Socket.IO for instant delivery
4. **Caching**: Consider adding Redis for frequently accessed rooms
5. **Indexing**: MongoDB indexes on roomId and timestamp for fast queries

---

## 🛠️ Customization

### Change Message Limit
Edit `backend/src/models/Chat.ts`:
```typescript
if (this.messages.length > 1000) {  // Change 1000 to desired limit
  this.messages = this.messages.slice(-1000);
}
```

### Customize Chat UI
Edit `components/Chat/ChatComponent.tsx`:
- Change colors in Tailwind classes
- Add emoji picker
- Add file upload button
- Modify message layout

### Add Message Reactions
```typescript
// In Chat.ts model
reactions?: {
  emoji: string;
  users: string[];
}[];
```

---

## 🐛 Common Issues

### Messages not saving?
- Check MongoDB connection in logs
- Verify Chat model is properly imported
- Ensure Socket.IO connection is established

### Typing indicator not working?
- Check Socket.IO event names match exactly
- Verify room is correctly passed
- Check for JavaScript errors in console

### Chat history not loading?
- Verify JWT token is valid
- Check MongoDB has data for the room
- Inspect `/api/chat/{roomId}` endpoint response

---

## 📝 Next Steps

1. **Integrate ChatComponent into Room.tsx**
   ```bash
   # See "Integration with Room Component" section above
   ```

2. **Test end-to-end**
   ```bash
   npm run dev  # Start everything
   # Create room, join, test chat
   ```

3. **Add to Production Environment**
   - Update MONGODB_URI for production
   - Update FRONTEND_URL in backend .env
   - Deploy backend and frontend

4. **Monitor Chat Performance**
   - Add logging for chat events
   - Monitor MongoDB collection size
   - Track Socket.IO connections

---

## 📚 Related Files

- Backend server: `backend/src/server.ts`
- Socket handlers: `backend/src/socket/handlers.ts`
- Room component: `components/Roompage/Room.tsx`
- Database models: `backend/src/models/`

---

Need help? Check the troubleshooting section or review the code comments for more details!
