# Chat Integration Guide

## Quick Start - 3 Steps

### Step 1: Add Chat to Room Component

Edit your `components/Roompage/Room.tsx`:

```tsx
import ChatComponent from "../Chat/ChatComponent";

// Add to your Room component props
interface RoomProps {
  // ... existing props
  socket: Socket | null;
  roomCode: string;
  userId: string;
  userName: string;
  userAvatar?: string;
}

// In your component JSX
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
      {/* Video Grid - Your existing code */}
      <div className="flex-1 flex flex-col gap-4 p-4">
        {/* Video participants */}
      </div>

      {/* Chat Sidebar */}
      <div className="w-96 border-l border-gray-700">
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

### Step 2: Update .env Variables

Make sure your `backend/.env` has:

```bash
# Already configured
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/vcfe
```

### Step 3: Test

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
npm run dev

# Then test chat feature
```

---

## Backend Files Structure

```
backend/
├── src/
│   ├── models/
│   │   └── Chat.ts                 ← Chat schema
│   ├── routes/
│   │   └── chat.ts                 ← Chat API endpoints
│   ├── socket/
│   │   └── handlers.ts             ← Updated with chat events
│   └── server.ts                   ← Updated with chat route
```

---

## Frontend Files Structure

```
components/
├── Chat/
│   └── ChatComponent.tsx            ← Reusable chat component
└── Roompage/
    └── Room.tsx                     ← Add ChatComponent here
```

---

## Features

✅ **Real-time messaging** - Messages sent via Socket.IO  
✅ **Typing indicators** - See when others are typing  
✅ **User avatars** - Show profile pictures next to messages  
✅ **Message timestamps** - Know when messages were sent  
✅ **Auto-scroll** - Always shows the latest messages  
✅ **Persistent storage** - Messages saved in MongoDB  
✅ **Keyboard shortcuts** - Press Enter to send  
✅ **System messages** - Notifications for events  

---

## API Endpoints

### Get Chat History
```bash
GET /api/chat/:roomId?limit=50&skip=0
Authorization: Bearer <token>
```

### Get Chat Statistics
```bash
GET /api/chat/:roomId/stats
Authorization: Bearer <token>
```

### Delete Chat
```bash
DELETE /api/chat/:roomId
Authorization: Bearer <token>
```

---

## Socket.IO Events

### Client → Server
```typescript
// Send message
socket.emit('send-message', {
  roomCode: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
});

// Typing indicators
socket.emit('typing', { roomCode, userName });
socket.emit('stop-typing', { roomCode, userName });
```

### Server → Client
```typescript
// Receive message
socket.on('new-message', (message) => { ... });

// Typing indicators
socket.on('user-typing', ({ userName }) => { ... });
socket.on('user-stop-typing', ({ userName }) => { ... });
```

---

## Customization

### Change Chat Width
Edit the `w-96` class in your Room component:
```tsx
{/* Change w-96 to w-80, w-[400px], etc */}
<div className="w-96 border-l border-gray-700">
```

### Change Colors
Edit classes in `ChatComponent.tsx`:
- `bg-gray-900` - Background
- `bg-gray-800` - Message bubble
- `text-blue-600` - Button color

### Change Message Limit
Edit `backend/src/models/Chat.ts`:
```typescript
if (this.messages.length > 1000) {  // Change 1000
  this.messages = this.messages.slice(-1000);
}
```

### Add More Features
Edit `ChatComponent.tsx`:
- Add emoji picker
- Add file upload button
- Add message reactions
- Add search functionality

---

## Troubleshooting

### Messages not appearing?
1. Check backend console for errors
2. Verify Socket.IO connection: `socket.connected`
3. Check MongoDB connection in logs
4. Verify roomCode matches exactly

### Chat box not visible?
1. Make sure ChatComponent is imported
2. Verify props are passed correctly
3. Check CSS classes (especially width)
4. Check browser console for JavaScript errors

### Typing indicator not working?
1. Verify socket events are emitted: `socket.emit('typing', ...)`
2. Check Socket.IO middleware settings
3. Verify room subscription with `socket.to(roomCode)`

### Messages not persistent?
1. Check MONGODB_URI in `.env`
2. Verify MongoDB cluster is running
3. Check collection exists in MongoDB
4. Review server logs for save errors

---

## Performance Tips

1. **Limit messages**: Currently keeps last 1000 messages
2. **Pagination**: Use `limit` and `skip` for large histories
3. **Debounce typing**: Already debounced at 3 seconds
4. **Lazy load**: Consider loading old messages on demand
5. **Index optimization**: MongoDB indexes already configured

---

## Security Considerations

- ✅ JWT required for all endpoints
- ✅ Input validation (5000 char limit)
- ✅ XSS protection via React
- ✅ CORS configured
- ✅ Rate limiting enabled
- ✅ Helmet security headers active

---

## Next Steps

1. **Test locally** with multiple browser windows
2. **Customize UI** to match your design
3. **Add features** from the roadmap (reactions, threads, etc.)
4. **Deploy** to production
5. **Monitor** chat performance and usage

---

## Related Documentation

- [CHAT_IMPLEMENTATION.md](./CHAT_IMPLEMENTATION.md) - Detailed technical docs
- [QUICK_START.md](./QUICK_START.md) - Setup instructions
- [FEATURES_ROADMAP.md](./FEATURES_ROADMAP.md) - Feature ideas

---

Need more help? Check the chat implementation guide or review the Socket.IO documentation!
