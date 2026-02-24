# VoiceRoom - Production-Ready Voice Communication Platform

A scalable, feature-rich voice calling application built with **Next.js**, **Node.js**, **WebRTC**, **MongoDB**, and **Redis**.

## 🎯 Features

### Core Communication
- ✅ **Peer-to-Peer WebRTC Audio** - Direct audio streaming with STUN/TURN servers
- ✅ **SFU-Ready Architecture** - Scalable Selective Forwarding Unit support (up to 500+ users per room)
- ✅ **Real-time Signaling** - Socket.IO for instant peer discovery and connection setup
- ✅ **Speaking Detection** - Visual indicators for active speakers
- ✅ **Voice Recording** - Automatic call recording with cloud storage

### Authentication & Authorization
- ✅ **OAuth2 SSO** - Google and GitHub sign-in
- ✅ **JWT Tokens** - Secure session management with refresh tokens
- ✅ **User Profiles** - Customizable profile with avatar and bio

### Calendar & Scheduling
- ✅ **Google Calendar Integration** - Create voice room events directly in Google Calendar
- ✅ **Schedule Rooms** - Plan calls in advance with automated invitations
- ✅ **Email Invites** - Send shareable links to participants
- ✅ **Invite Management** - Accept/decline room invitations with tokens

### Social Features
- ✅ **Contact Management** - Build contact list from previous calls
- ✅ **User Search** - Find and add users by name or email
- ✅ **Recent Calls** - Track recent rooms and participants
- ✅ **Room History** - View analytics and call metadata

### Advanced Capabilities
- ✅ **Shareable Room Links** - Short codes for easy sharing (like TinyURL)
- ✅ **Call Analytics** - Track duration, participants, peak usage
- ✅ **Multi-room Support** - Create unlimited rooms
- ✅ **Responsive Design** - Beautiful UI with Tailwind CSS
- ✅ **Dark Mode** - Modern dark theme throughout

## 🏗️ Architecture

### Technology Stack

**Frontend:**
- Next.js 16 + React 19
- TypeScript
- Tailwind CSS
- Socket.IO Client

**Backend:**
- Node.js + Express
- TypeScript
- MongoDB (Database)
- Redis (Caching & Session Store)
- Socket.IO (Real-time WebSocket)
- Passport.js (OAuth2)
- Google APIs (Calendar Integration)

**Infrastructure:**
- Docker & Docker Compose
- Environment-based Configuration

### System Architecture

```
┌─────────────────────────────────────────────────────┐
│  Frontend (Next.js / React)                         │
│  ├─ Auth Pages (Google/GitHub OAuth)                │
│  ├─ Dashboard (Room Management)                     │
│  ├─ Room Page (Voice Communication)                 │
│  ├─ Calendar (Schedule Rooms)                       │
│  └─ User Profile & Settings                         │
└─────────────┬───────────────────────────────────────┘
              │ HTTP + WebSocket
┌─────────────▼───────────────────────────────────────┐
│  Backend (Express + Socket.IO)                      │
│  ├─ Authentication Routes                          │
│  ├─ Room Management APIs                           │
│  ├─ User & Profile APIs                            │
│  ├─ Calendar Integration                           │
│  ├─ WebSocket Signaling                            │
│  └─ Analytics Collection                           │
└─────────────┬─────────────────┬─────────────────────┘
              │                 │
    ┌─────────▼──────┐    ┌────▼────────────┐
    │  MongoDB       │    │  Redis          │
    │  └─ Users      │    │  └─ Sessions    │
    │  └─ Rooms      │    │  └─ Cache       │
    │  └─ Invites    │    │  └─ Analytics   │
    │  └─ Analytics  │    └─────────────────┘
    └────────────────┘
```

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn
- Docker & Docker Compose (optional)
- Google OAuth2 credentials
- GitHub OAuth2 credentials (optional)
- MongoDB Atlas account or local MongoDB
- Redis (or use Docker)

### 1. Clone & Setup

```bash
# Clone the repository
git clone <repo-url>
cd vcfe

# Install frontend dependencies
npm install

# Install backend dependencies
cd backend && npm install
cd ..
```

### 2. Environment Configuration

#### Frontend (.env.local)
```bash
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
NEXT_PUBLIC_GITHUB_CLIENT_ID=your-github-client-id
```

#### Backend (.env)
```bash
# Copy from .env.example
cp backend/.env.example backend/.env

# Edit with your credentials
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/vcfe
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRY=7d

# OAuth2 - Google
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3001/auth/google/callback

# OAuth2 - GitHub (optional)
GITHUB_CLIENT_ID=your-client-id
GITHUB_CLIENT_SECRET=your-client-secret

# Google Calendar API
GOOGLE_CALENDAR_API_KEY=your-api-key

# AWS S3 (for recordings)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_S3_BUCKET=vcfe-recordings
```

### 3. Get OAuth2 Credentials

#### Google OAuth2
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable Google+ API and Google Calendar API
4. Create OAuth2 credentials (Web Application)
5. Add authorized redirect URIs:
   - `http://localhost:3001/auth/google/callback`
   - `https://yourdomain.com/auth/google/callback` (production)

#### GitHub OAuth2
1. Go to GitHub Settings → Developer Settings → OAuth Apps
2. Create new OAuth App
3. Set Authorization callback URL:
   - `http://localhost:3001/auth/github/callback`

### 4. Run with Docker (Recommended)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down
```

### 5. Run Locally

#### Terminal 1: MongoDB
```bash
# macOS (with homebrew)
brew services start mongodb-community

# Or use Docker
docker run -d -p 27017:27017 mongo:7
```

#### Terminal 2: Redis
```bash
# macOS (with homebrew)
brew services start redis

# Or use Docker
docker run -d -p 6379:6379 redis:7-alpine
```

#### Terminal 3: Backend
```bash
cd backend
npm run dev
```

#### Terminal 4: Frontend
```bash
npm run dev
```

Visit `http://localhost:3000` in your browser!

## 🎨 Key Pages & Components

### Frontend Pages

- **`/`** - Homepage with login/signup
- **`/auth`** - OAuth2 authentication
- **`/dashboard`** - Room management & creation
- **`/room/[roomCode]`** - Active voice call with participants
- **`/join/[roomCode]`** - Join existing room
- **`/calendar`** - Schedule rooms and manage invites
- **`/profile`** - User settings and profile management
- **`/contacts`** - Contact list and recent calls

### Backend APIs

#### Authentication
- `GET /auth/google` - Initiate Google OAuth
- `GET /auth/google/callback` - Google OAuth callback
- `GET /auth/github` - Initiate GitHub OAuth
- `POST /auth/refresh` - Refresh access token
- `GET /auth/me` - Get current user

#### Rooms
- `POST /api/rooms` - Create new room
- `GET /api/rooms/:roomCode` - Get room details
- `GET /api/rooms/user/my-rooms` - List user's rooms
- `PATCH /api/rooms/:roomId` - Update room
- `DELETE /api/rooms/:roomId` - Delete room
- `GET /api/rooms/:roomId/analytics` - Get call analytics

#### Users
- `GET /api/users/profile/:userId` - Get user profile
- `PATCH /api/users/profile` - Update profile
- `GET /api/users/contacts` - Get contacts
- `GET /api/users/search` - Search users

#### Calendar
- `GET /api/calendar/events` - Get calendar events
- `POST /api/calendar/create-event` - Create calendar event
- `POST /api/calendar/send-invites` - Send room invites
- `POST /api/calendar/accept-invite/:token` - Accept invite

## 🔄 WebRTC Signaling Flow

1. **User A Joins Room**
   ```
   A connects → Backend stores in Redis cache
            → Socket.IO notifies other users
   ```

2. **User B Joins Room**
   ```
   B connects → Backend sends list of existing users to B
            → B creates WebRTC peer for A
            → B sends SDP offer via Socket.IO
   ```

3. **Peer Connection Established**
   ```
   A receives offer → Creates answer → Sends via Socket.IO
   B receives answer → Sets remote description
   Both exchange ICE candidates → Audio flows P2P
   ```

4. **User Leaves**
   ```
   A disconnects → Socket.IO notifies B
   B closes peer connection → Cleans up resources
   ```

## 📊 Database Schema

### Users Collection
```typescript
{
  _id: ObjectId,
  email: string,
  name: string,
  avatar?: string,
  provider: 'google' | 'github' | 'local',
  bio?: string,
  phone?: string,
  createdAt: Date,
  updatedAt: Date
}
```

### Rooms Collection
```typescript
{
  _id: ObjectId,
  name: string,
  roomCode: string (unique),
  createdBy: ObjectId (ref User),
  participants: ObjectId[] (ref User),
  scheduledTime?: Date,
  calendarEventId?: string,
  recordingUrl?: string,
  maxParticipants: number,
  isActive: boolean,
  metadata: {
    duration?: number,
    peakParticipants: number
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Invites Collection
```typescript
{
  _id: ObjectId,
  room: ObjectId (ref Room),
  inviter: ObjectId (ref User),
  inviteeEmail: string,
  inviteeId?: ObjectId,
  status: 'pending' | 'accepted' | 'declined',
  token: string (unique),
  expiresAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## 🔒 Security Features

- ✅ **HTTPS Only** - All connections encrypted
- ✅ **JWT Tokens** - Secure session management
- ✅ **CORS Protection** - Cross-origin request validation
- ✅ **Rate Limiting** - Prevent abuse (100 requests/15 min)
- ✅ **Helmet.js** - HTTP security headers
- ✅ **DTLS-SRTP** - Encrypted WebRTC media
- ✅ **Environment Variables** - Secrets never in code

## 📈 Scalability Path

### Current (Mesh P2P)
- ✅ Max 50 users per room
- ✅ Low server load
- ✅ Direct latency
- ❌ Client-side processing

### Future (SFU Upgrade)
- ✅ 500+ users per room
- ✅ Server-side bandwidth management
- ✅ Better quality control
- ✅ Recording at server-side

### Implementation
```
// Easy swap with Mediasoup SFU
// Just change socket handlers to route through SFU
// No frontend changes required!
```

## 🚢 Deployment

### Heroku / Railway
```bash
# Set environment variables in dashboard
# Connect GitHub repo
# Auto-deploy on push
```

### AWS EC2
```bash
# SSH to instance
ssh -i key.pem ubuntu@ip

# Install Node.js, Docker
curl -sL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt-get install -y nodejs docker.io docker-compose

# Clone repo and start
git clone <url>
cd vcfe
docker-compose -f docker-compose.prod.yml up -d
```

### Docker Hub Registry
```bash
# Build and push image
docker build -t yourname/vcfe-backend:latest backend/
docker push yourname/vcfe-backend:latest

# Deploy anywhere with Docker
```

## 📝 Environment Variables Reference

See `.env.example` files in root and `backend/` directories for complete list.

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Troubleshooting

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
mongosh

# On macOS
brew services start mongodb-community
```

### Redis Connection Issues
```bash
# Check if Redis is running
redis-cli ping  # Should return PONG

# On macOS
brew services start redis
```

### OAuth Callback Issues
- Ensure redirect URIs match exactly in OAuth provider settings
- Check `FRONTEND_URL` and `GOOGLE_CALLBACK_URL` in `.env`

### WebRTC Connection Fails
- Check STUN/TURN server accessibility
- Verify UDP ports 49152-65535 are open
- Check browser console for detailed errors

## 📞 Support

For issues, questions, or feature requests:
- Open a GitHub Issue
- Check existing issues first
- Provide reproduction steps

## 🎓 Learning Resources

- [WebRTC Documentation](https://webrtc.org/)
- [Socket.IO Guide](https://socket.io/docs/)
- [MongoDB Docs](https://docs.mongodb.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Express.js Guide](https://expressjs.com/)

---

Made with ❤️ for crystal-clear voice communication.
