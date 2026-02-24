# 🚀 How to Run VCFE (Voice Call Feature Engine)

## ⚡ Quick Start (5 Minutes)

### Prerequisites
- Node.js 18+ and npm installed
- MongoDB running locally (or use MongoDB Atlas)
- Redis running locally (optional)

### Quick Start Command
```bash
# Terminal 1: Backend
cd backend
npm install
npm run dev

# Terminal 2: Frontend (new terminal)
npm install
npm run dev

# Then open: http://localhost:3000
```

Done! 🎉

---

## 📋 Full Setup Guide

### Step 1: Prerequisites Installation

#### macOS
```bash
# Install Node.js (if not already installed)
brew install node

# Install MongoDB locally (optional - use MongoDB Atlas instead)
brew tap mongodb/brew
brew install mongodb-community

# Install Redis (optional)
brew install redis
```

#### Linux (Ubuntu/Debian)
```bash
# Install Node.js
sudo apt update
sudo apt install nodejs npm

# Install MongoDB
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt update
sudo apt install mongodb-org

# Install Redis
sudo apt install redis-server
```

#### Windows
```powershell
# Using Chocolatey
choco install nodejs
choco install mongodb
choco install redis

# OR use Docker (recommended)
# Install Docker Desktop from https://www.docker.com/products/docker-desktop
```

---

### Step 2: Clone & Install Dependencies

```bash
# Navigate to project directory
cd /home/gagan/Desktop/vcfe

# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..
```

---

### Step 3: Verify Configuration

#### Check Environment Files
```bash
# Backend config
cat backend/.env

# Frontend config
cat .env.local
```

#### What You Should See
**backend/.env:**
```
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
MONGODB_URI=mongodb://localhost:27017/vcfe
```

**.env.local:**
```
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

---

### Step 4: Start Services

#### Option A: Manual Setup

**Terminal 1 - MongoDB** (if running locally)
```bash
# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows (or use Docker)
```

**Terminal 2 - Redis** (optional)
```bash
# macOS
brew services start redis

# Linux
sudo systemctl start redis-server

# Or just skip this - Redis is optional
```

**Terminal 3 - Backend**
```bash
cd backend
npm run dev
```

**Terminal 4 - Frontend** (new terminal)
```bash
npm run dev
```

---

#### Option B: Docker Setup (Recommended)

```bash
# Start MongoDB and Redis with Docker Compose
docker-compose up -d

# Verify services are running
docker-compose ps

# View logs
docker-compose logs -f
```

**Then in separate terminals:**
```bash
# Terminal 1: Backend
cd backend
npm install
npm run dev

# Terminal 2: Frontend
npm install
npm run dev
```

---

#### Option C: Use MongoDB Atlas Cloud (Recommended for Beginners)

```bash
# 1. Go to https://www.mongodb.com/cloud/atlas
# 2. Sign up for free account
# 3. Create a free cluster
# 4. Get connection string
# 5. Update backend/.env:
#    MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/vcfe

# Then just start backend and frontend locally
cd backend && npm run dev
npm run dev  # in another terminal
```

---

### Step 5: Access the Application

Open your browser:
```
Frontend:  http://localhost:3000
Backend:   http://localhost:3001
Health:    http://localhost:3001/health
```

---

## ✅ Testing the Setup

### 1. Check Backend Health
```bash
curl http://localhost:3001/health
```

**Expected Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-02-23T09:30:00Z"
}
```

### 2. Test Google OAuth Login
1. Open http://localhost:3000 in browser
2. Click "Login with Google"
3. Sign in with your Google account
4. Should redirect to dashboard
5. ✅ OAuth working!

### 3. Test Chat Feature
1. Create a room (click "Create Room")
2. Copy the room code
3. Open another browser tab
4. Paste room code and join
5. Send messages
6. Messages should appear in both tabs
7. ✅ Chat working!

### 4. Test WebRTC Audio
1. Both users in same room
2. Click "Unmute"
3. Should hear audio from other user
4. ✅ WebRTC working!

---

## 🛠️ Development Commands

### Frontend
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production build
npm start

# Run linter
npm run lint

# Run tests (if configured)
npm run test
```

### Backend
```bash
cd backend

# Start development server
npm run dev

# Build TypeScript
npm run build

# Start production build
npm start

# Run linter
npm run lint

# Run tests (if configured)
npm run test
```

---

## 📊 Project Structure

```
vcfe/
├── backend/                    # Express.js backend
│   ├── src/
│   │   ├── models/            # MongoDB models
│   │   ├── routes/            # API endpoints
│   │   ├── socket/            # WebRTC signaling
│   │   ├── middleware/        # Auth & validation
│   │   ├── utils/             # Helper functions
│   │   ├── config/            # Configuration
│   │   └── server.ts          # Main server file
│   ├── .env                   # Backend config
│   ├── package.json
│   └── tsconfig.json
│
├── app/                        # Next.js app (frontend)
│   ├── page.tsx               # Home page
│   ├── auth/                  # Auth pages
│   ├── dashboard/             # Dashboard pages
│   ├── room/                  # Room pages
│   └── layout.tsx             # Root layout
│
├── components/                 # React components
│   ├── Chat/
│   ├── Roompage/
│   └── Homepage/
│
├── hooks/                      # Custom React hooks
├── lib/                        # Utility libraries
├── public/                     # Static files
│
├── .env.local                 # Frontend config
├── package.json               # Frontend dependencies
├── next.config.ts             # Next.js config
├── tsconfig.json              # TypeScript config
├── tailwind.config.js         # Tailwind CSS config
│
└── docker-compose.yml         # Docker services
```

---

## 🆘 Troubleshooting

### "Port 3001 already in use"
```bash
# Find and kill process using port 3001
lsof -i :3001
kill -9 <PID>

# Or use a different port
PORT=3002 npm run dev
```

### "Port 3000 already in use"
```bash
# Find and kill process using port 3000
lsof -i :3000
kill -9 <PID>

# Or use a different port in package.json
```

### "Cannot connect to MongoDB"
```bash
# Check if MongoDB is running
# macOS
brew services list

# Linux
sudo systemctl status mongod

# Or use MongoDB Atlas instead
# Update MONGODB_URI in backend/.env
```

### "Cannot find module"
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

cd backend
rm -rf node_modules package-lock.json
npm install
cd ..
```

### "Google login not working"
```
1. Make sure using http://localhost:3000 (not 127.0.0.1)
2. Check Google OAuth credentials in backend/.env
3. Verify callback URL: http://localhost:3001/auth/google/callback
4. Check browser console for errors
```

### "Chat not showing"
```
1. Check backend logs for errors
2. Verify MongoDB is connected
3. Check browser console for errors
4. Verify Socket.IO is connected
```

### "No audio in WebRTC"
```
1. Check browser permissions (allow camera/mic)
2. Check STUN/TURN server configuration
3. Check firewall/proxy settings
4. Try different browser
```

---

## 📈 Monitoring

### View Backend Logs
```bash
# Backend console shows:
# - Server startup
# - Socket.IO connections
# - API requests
# - Database operations
# - Errors

cd backend
npm run dev  # Logs appear here
```

### View Frontend Logs
```bash
# Open browser DevTools: F12
# - Console tab: JavaScript errors
# - Network tab: API calls
# - Application tab: LocalStorage (tokens)
```

### Check Health Status
```bash
curl http://localhost:3001/health
```

---

## 🔄 Database

### MongoDB Collections

Collections created automatically:
- `users` - User accounts and profiles
- `rooms` - Voice call rooms
- `chats` - Chat messages
- `invites` - Calendar invites
- `callanalytics` - Call statistics

### View Data (Using MongoDB Compass)
```bash
# Download from: https://www.mongodb.com/products/tools/compass
# Connect to: mongodb://localhost:27017/vcfe
```

---

## 🚀 Production Deployment

### Using Docker
```bash
# Build Docker images
docker-compose build

# Run in production mode
docker-compose up -d

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Using Render/Railway/Heroku
See `PRODUCTION_SETUP.md` for detailed deployment instructions.

---

## 📚 Documentation

- **Quick Start**: `QUICK_START.md`
- **Chat Setup**: `CHAT_QUICK_GUIDE.md`
- **OAuth Setup**: `OAUTH_REDIRECT_URIS.md`
- **Deployment**: `COMPLETE_SETUP_GUIDE.md`
- **Commands**: `QUICK_COMMANDS.md`
- **All Docs**: `DOCUMENTATION_FILES.md`

---

## ✨ Features to Test

After running the project, test these features:

- [x] Google OAuth login
- [x] Create voice room
- [x] Join room with code
- [x] Real-time chat
- [x] Typing indicators
- [x] WebRTC audio
- [x] Mute/unmute
- [x] Leave room
- [x] Room analytics
- [x] User profiles

---

## 🎯 Common Development Workflows

### Adding a New Feature
1. Create feature branch: `git checkout -b feature/your-feature`
2. Backend: Add routes/models in `backend/src/`
3. Frontend: Add pages/components in `app/` or `components/`
4. Test locally
5. Commit changes: `git add . && git commit -m "feat: your feature"`

### Debugging Backend
```bash
# Add console logs
console.log('debugging info', variable)

# Check logs in terminal running: npm run dev
# TypeScript types help catch errors early
```

### Debugging Frontend
```bash
# Use React DevTools (browser extension)
# Check Network tab for API calls
# Check Console tab for JavaScript errors
# Use debugger: debugger; in code
```

---

## 📋 Environment Variables

### Required for Backend (.env)
```
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-secret
MONGODB_URI=mongodb://localhost:27017/vcfe
```

### Required for Frontend (.env.local)
```
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id
```

### Optional
```
GITHUB_CLIENT_ID=for-github-oauth
GITHUB_CLIENT_SECRET=for-github-oauth
AWS_ACCESS_KEY_ID=for-recording-feature
AWS_SECRET_ACCESS_KEY=for-recording-feature
REDIS_URL=redis://localhost:6379
```

---

## 🎊 Success Checklist

When everything is running correctly, you should see:

✅ Backend startup message: `🚀 Server running on http://localhost:3001`  
✅ Frontend startup message: `▲ Next.js running on http://localhost:3000`  
✅ Health check returns: `{"status": "ok"}`  
✅ Can login with Google OAuth  
✅ Can create and join rooms  
✅ Chat messages appear in real-time  
✅ WebRTC audio works  
✅ No console errors  

---

## 💡 Tips

1. **Use VS Code** for best development experience
2. **Install Postman** to test API endpoints
3. **Use MongoDB Compass** to view database
4. **Use React DevTools** to debug components
5. **Keep terminals organized** (use tmux or iTerm2)
6. **Check logs frequently** for errors
7. **Clear cache** if things act weird: `rm -rf .next`

---

## 🔗 Quick Links

- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- Health: http://localhost:3001/health
- MongoDB Atlas: https://www.mongodb.com/cloud/atlas
- GitHub: https://github.com/PulkitSharma-Git/vcfe

---

## 📞 Need Help?

1. Check `DOCUMENTATION_FILES.md` for all available docs
2. Check console/logs for error messages
3. Review `QUICK_COMMANDS.md` for common issues
4. Check the troubleshooting section above

---

**Last Updated**: February 23, 2026  
**Status**: ✅ Ready to Run  
**Tested On**: macOS, Linux, Windows (with Docker)  

Happy development! 🚀
