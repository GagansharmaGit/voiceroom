# Project File Structure

```
vcfe/ (root)
│
├── 📁 backend/                          # Express.js Backend
│   ├── 📁 src/
│   │   ├── 📁 config/
│   │   │   └── passport.ts              # OAuth2 strategies (Google, GitHub)
│   │   │
│   │   ├── 📁 db/
│   │   │   ├── mongodb.ts               # MongoDB connection & setup
│   │   │   ├── redis.ts                 # Redis connection & setup
│   │   │   └── migrations.ts            # Database migration runner
│   │   │
│   │   ├── 📁 middleware/
│   │   │   └── auth.ts                  # JWT verification middleware
│   │   │
│   │   ├── 📁 models/
│   │   │   ├── User.ts                  # User schema (OAuth profiles)
│   │   │   ├── Room.ts                  # Room schema (call sessions)
│   │   │   ├── Invite.ts                # Invite schema (calendar invites)
│   │   │   └── CallAnalytics.ts         # Analytics schema (call metrics)
│   │   │
│   │   ├── 📁 routes/
│   │   │   ├── auth.ts                  # Authentication endpoints
│   │   │   │                            # - OAuth flows (Google, GitHub)
│   │   │   │                            # - Token refresh
│   │   │   │                            # - User profile retrieval
│   │   │   │
│   │   │   ├── rooms.ts                 # Room management endpoints
│   │   │   │                            # - Create/read/update/delete rooms
│   │   │   │                            # - List user rooms
│   │   │   │                            # - Get room analytics
│   │   │   │
│   │   │   ├── users.ts                 # User endpoints
│   │   │   │                            # - Profile management
│   │   │   │                            # - Contact list
│   │   │   │                            # - User search
│   │   │   │
│   │   │   └── calendar.ts              # Calendar integration
│   │   │                                # - Google Calendar sync
│   │   │                                # - Create calendar events
│   │   │                                # - Send/accept invites
│   │   │
│   │   ├── 📁 socket/
│   │   │   └── handlers.ts              # Socket.IO event handlers
│   │   │                                # - Room join/leave
│   │   │                                # - WebRTC signaling
│   │   │                                # - User state management
│   │   │
│   │   ├── 📁 utils/
│   │   │   ├── logger.ts                # Pino logging setup
│   │   │   ├── jwt.ts                   # JWT token generation/verification
│   │   │   └── generators.ts            # ID generators (room codes, tokens)
│   │   │
│   │   ├── 📁 migrations/
│   │   │   └── 001-initial.ts           # Initial DB schema & indexes
│   │   │
│   │   ├── 📁 scripts/
│   │   │   └── seed.ts                  # Database seeding for dev
│   │   │
│   │   └── server.ts                    # Main Express app setup
│   │
│   ├── 📁 dist/                         # Compiled JavaScript (generated)
│   ├── 📁 node_modules/                 # Dependencies (generated)
│   │
│   ├── Dockerfile                       # Container image definition
│   ├── package.json                     # Node dependencies & scripts
│   ├── package-lock.json                # Locked dependency versions
│   ├── tsconfig.json                    # TypeScript configuration
│   ├── .env.example                     # Environment variables template
│   ├── .gitignore                       # Git ignore rules
│   └── README.md                        # Backend documentation
│
├── 📁 app/                              # Next.js App Router (Frontend)
│   ├── 📁 auth/
│   │   └── page.tsx                     # OAuth login page (Google & GitHub)
│   │
│   ├── 📁 dashboard/
│   │   └── page.tsx                     # Room management dashboard
│   │                                    # - List user's rooms
│   │                                    # - Create new room
│   │                                    # - Share room links
│   │
│   ├── 📁 join/
│   │   └── [roomCode]/
│   │       └── page.tsx                 # Join room by code
│   │                                    # - Validate room
│   │                                    # - Redirect to room
│   │
│   ├── 📁 room/
│   │   └── [roomId]/
│   │       └── page.tsx                 # Active voice call page
│   │                                    # - Display participants
│   │                                    # - Mute/unmute controls
│   │                                    # - Leave button
│   │                                    # - Speaking indicators
│   │
│   ├── layout.tsx                       # Root layout
│   ├── page.tsx                         # Home page
│   └── globals.css                      # Global styles
│
├── 📁 components/
│   ├── CustomCursor.tsx                 # Custom cursor component
│   │
│   ├── 📁 Homepage/
│   │   └── Homepage.tsx                 # Landing page component
│   │                                    # - Login form
│   │                                    # - Animated background
│   │                                    # - Room name input
│   │
│   ├── 📁 Roompage/
│   │   └── Room.tsx                     # Room UI component
│   │                                    # - Participant grid
│   │                                    # - Controls bar
│   │                                    # - User tiles with avatars
│   │
│   └── 📁 Calendar/                     # [To be added]
│       └── CalendarView.tsx             # Google Calendar integration UI
│
├── 📁 hooks/
│   ├── useMouseTracker.ts               # Mouse position tracking
│   ├── useVoiceRoom.ts                  # Voice room state management
│   │                                    # - Join/leave room
│   │                                    # - Manage mute state
│   │                                    # - Track participants
│   │                                    # - Speaking detection
│   └── 📁 useCalendar.ts                # [To be added] Calendar integration
│
├── 📁 lib/
│   ├── socket.ts                        # Socket.IO client configuration
│   ├── peerManager.ts                   # WebRTC peer creation & management
│   │                                    # - createPeer() for initiator
│   │                                    # - addPeer() for responder
│   │                                    # - ICE servers (STUN/TURN)
│   ├── roomManager.ts                   # Room lifecycle management
│   │                                    # - Socket event handlers
│   │                                    # - Room join/leave logic
│   │                                    # - User state management
│   ├── userManager.ts                   # User list & state
│   │                                    # - Track participants
│   │                                    # - Speaking status
│   ├── audioAnalysis.ts                 # Audio analysis for speaking detection
│   │                                    # - FFT analysis
│   │                                    # - Volume threshold
│   ├── webrtc.ts                        # WebRTC exports (barrel)
│   └── 📁 api.ts                        # [To be added] API client functions
│
├── 📁 public/                           # Static assets
│   ├── favicon.ico
│   └── robots.txt
│
├── 🐳 docker-compose.yml                # Multi-container orchestration
│                                        # - MongoDB service
│                                        # - Redis service
│                                        # - Backend service
│                                        # - Volumes for persistence
│
├── 📄 QUICK_START.md                    # Get running in 5 minutes
│                                        # - Docker setup
│                                        # - Local development
│                                        # - OAuth credentials
│                                        # - Troubleshooting
│
├── 📄 PRODUCTION_SETUP.md               # Complete production guide
│                                        # - Architecture overview
│                                        # - Technology stack
│                                        # - Environment configuration
│                                        # - Database schemas
│                                        # - API documentation
│                                        # - Security features
│                                        # - Deployment options
│
├── 📄 IMPLEMENTATION_SUMMARY.md         # What's been built
│                                        # - Completed features
│                                        # - File structure
│                                        # - Database overview
│                                        # - Next steps
│
├── 📄 FEATURES_ROADMAP.md               # 29 feature ideas
│                                        # - Priority ranking
│                                        # - Implementation effort
│                                        # - Revenue potential
│                                        # - Code examples
│
├── 📄 DEPLOYMENT.md                     # [To be created]
│                                        # - Docker deployment
│                                        # - AWS/Heroku/Railway setup
│                                        # - CI/CD with GitHub Actions
│                                        # - Monitoring & logging
│
├── 📄 API_DOCUMENTATION.md              # [To be created]
│                                        # - Endpoint reference
│                                        # - Request/response examples
│                                        # - Error codes
│                                        # - Rate limiting
│
├── 📄 ARCHITECTURE.md                   # [To be created]
│                                        # - System design
│                                        # - Data flow
│                                        # - Scaling strategy
│                                        # - Security model
│
├── package.json                         # Frontend dependencies
│   │                                    # - Next.js 16
│   │                                    # - React 19
│   │                                    # - Socket.IO client
│   │                                    # - Tailwind CSS
│   │                                    # - And more...
│
├── tsconfig.json                        # TypeScript configuration
├── tailwind.config.js                   # Tailwind CSS config
├── next.config.ts                       # Next.js configuration
├── .env.example                         # Frontend env template
├── .gitignore                           # Git ignore rules
├── eslint.config.mjs                    # ESLint configuration
├── postcss.config.mjs                   # PostCSS configuration
└── README.md                            # Main documentation
```

## 📊 File Statistics

```
Backend (TypeScript):
- Models: 4 files (User, Room, Invite, CallAnalytics)
- Routes: 4 files (auth, rooms, users, calendar)
- Utilities: 3 files (logger, jwt, generators)
- Total Backend: ~2,000+ lines of TypeScript

Frontend (Next.js + React):
- Pages: 5 files (auth, dashboard, join, room, home)
- Components: 3 components (CustomCursor, Homepage, Room)
- Hooks: 2 hooks (useMouseTracker, useVoiceRoom)
- Libraries: 6 files (socket, peerManager, roomManager, etc.)
- Total Frontend: ~1,500+ lines of TypeScript/JSX

Documentation:
- QUICK_START.md: Implementation guide
- PRODUCTION_SETUP.md: Complete setup manual
- IMPLEMENTATION_SUMMARY.md: Status overview
- FEATURES_ROADMAP.md: Feature ideas & roadmap

Docker:
- 1 Dockerfile
- 1 docker-compose.yml
- Ready for production deployment
```

## 🎯 Key Files to Understand

### Start Here:
1. **QUICK_START.md** - Get running
2. **IMPLEMENTATION_SUMMARY.md** - See what's built
3. **backend/src/server.ts** - Main backend entry

### Understand the Flow:
4. **backend/src/socket/handlers.ts** - Real-time signaling
5. **backend/src/routes/rooms.ts** - Room management
6. **lib/roomManager.ts** - Frontend room logic
7. **lib/peerManager.ts** - WebRTC peer setup

### Add Features:
8. **FEATURES_ROADMAP.md** - What to build next
9. **backend/src/routes/*.ts** - Add new endpoints
10. **app/[page]/page.tsx** - Add new UI pages

## 🚀 Quick Navigation

- **Need to run it?** → See QUICK_START.md
- **Want to understand architecture?** → See PRODUCTION_SETUP.md
- **Looking for features to add?** → See FEATURES_ROADMAP.md
- **Deploying to production?** → See DEPLOYMENT.md (coming soon)
- **Building API integrations?** → See API_DOCUMENTATION.md (coming soon)
- **Understanding the code?** → Check comments in source files

## ✅ What's Production-Ready

These are ready to deploy:
- ✅ Backend API (Express + Socket.IO)
- ✅ Database (MongoDB + Redis)
- ✅ Authentication (OAuth2)
- ✅ Frontend (Next.js)
- ✅ Docker setup
- ✅ Error handling
- ✅ Logging

These need finishing:
- 🔨 Chat feature
- 🔨 Screen sharing UI
- 🔨 Recording UI
- 🔨 Calendar UI
- 🔨 Analytics dashboard

---

Everything is organized for scalability, readability, and maintainability. 
Enjoy building! 🚀
