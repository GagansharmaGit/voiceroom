# Quick Start Guide - VoiceRoom Production Setup

This guide will get you running in **5 minutes** with Docker or **15 minutes** locally.

## ⚡ Fastest Way: Docker Compose (Recommended)

### Step 1: Clone & Setup Env
```bash
git clone <repo-url>
cd vcfe

# Copy env files
cp .env.example .env.local
cp backend/.env.example backend/.env
```

### Step 2: Add Your OAuth Credentials

Edit `backend/.env`:
```env
# Get these from Google Cloud & GitHub OAuth Apps
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx
GITHUB_CLIENT_ID=xxx
GITHUB_CLIENT_SECRET=xxx
```

### Step 3: Start Everything
```bash
docker-compose up -d

# Wait 30 seconds for services to start
sleep 30

# Run migrations
docker-compose exec backend npm run seed
```

### Step 4: Access the App
- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- MongoDB: localhost:27017
- Redis: localhost:6379

---

## 🏠 Local Development (No Docker)

### Prerequisites
```bash
# Install Node 20+
node --version  # Should be v20+

# Install & start MongoDB
# macOS with Homebrew:
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# macOS with Docker:
docker run -d -p 27017:27017 mongo:7

# Install & start Redis
# macOS with Homebrew:
brew install redis
brew services start redis

# macOS with Docker:
docker run -d -p 6379:6379 redis:7-alpine
```

### Step 1: Setup Frontend
```bash
npm install
cp .env.example .env.local

# Edit .env.local with your settings
cat > .env.local << EOF
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id
NEXT_PUBLIC_GITHUB_CLIENT_ID=your-github-client-id
EOF
```

### Step 2: Setup Backend
```bash
cd backend
npm install

# Copy & edit .env
cp .env.example .env

cat > .env << 'EOF'
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000

MONGODB_URI=mongodb://localhost:27017/vcfe
REDIS_URL=redis://localhost:6379

JWT_SECRET=dev-secret-key-change-in-prod
JWT_EXPIRY=7d

GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3001/auth/google/callback

GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
GITHUB_CALLBACK_URL=http://localhost:3001/auth/github/callback

GOOGLE_CALENDAR_API_KEY=your-api-key
EOF
```

### Step 3: Start Services

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
# Should show: 🚀 Server running on http://localhost:3001
```

**Terminal 2 - Frontend:**
```bash
npm run dev
# Should show: ▲ Next.js 16.1.6
```

### Step 4: Open in Browser
```bash
open http://localhost:3000
```

---

## 🔐 Getting OAuth Credentials

### Google OAuth (Recommended)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **Create Project** → Name it "VoiceRoom Dev"
3. Enable APIs:
   - Search "Google+ API" → Enable
   - Search "Google Calendar API" → Enable
4. Create OAuth Credentials:
   - Click **Create Credentials** → **OAuth 2.0 Client ID**
   - Application Type: **Web Application**
   - Authorized JavaScript Origins: `http://localhost:3000`
   - Authorized Redirect URIs:
     - `http://localhost:3001/auth/google/callback`
     - `http://localhost:3000/auth/callback`
5. Copy **Client ID** and **Client Secret**
6. Paste into your `.env` files

### GitHub OAuth

1. Go to GitHub Settings → [Developer settings](https://github.com/settings/developers)
2. Click **New OAuth App**
3. Fill form:
   - Application name: "VoiceRoom Dev"
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3001/auth/github/callback`
4. Copy **Client ID** and **Client Secret**
5. Paste into your `.env` files

---

## ✅ Verify Everything Works

### Test Backend
```bash
curl http://localhost:3001/health
# Should return: {"status":"ok","timestamp":"..."}
```

### Test Frontend
```bash
open http://localhost:3000
# Should see login page with Google & GitHub buttons
```

### Test Database
```bash
# MongoDB
mongosh
> db.users.find()

# Redis
redis-cli
> PING
# PONG
```

---

## 📚 Common Commands

### Docker
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop all services
docker-compose down

# Rebuild images
docker-compose up -d --build
```

### Frontend
```bash
npm run dev      # Start dev server
npm run build    # Build for production
npm run start    # Run production build
npm run lint     # Check for errors
```

### Backend
```bash
npm run dev      # Start with auto-reload
npm run build    # Build TypeScript
npm start        # Run compiled JS
npm run seed     # Seed test data
```

---

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Kill process using port 3000 or 3001
# macOS/Linux:
lsof -i :3000
kill -9 <PID>

# Windows:
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### MongoDB Connection Error
```bash
# Make sure MongoDB is running
mongosh

# If not installed, install it:
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

### Redis Connection Error
```bash
# Make sure Redis is running
redis-cli ping

# If not installed:
brew install redis
brew services start redis
```

### OAuth Redirect Not Working
- Check `FRONTEND_URL` in `.env` matches your browser URL
- Check redirect URIs in OAuth provider settings
- Clear browser cookies and cache

### WebRTC No Sound
- Check microphone permissions (browser will ask)
- Check console for errors: F12 → Console tab
- Test with another browser tab first

---

## 🚀 Next Steps

1. **Create a Room** - Click "Create New Room" in dashboard
2. **Copy Share Link** - Share with friends
3. **Test Voice Call** - Open link in another browser window
4. **Schedule on Calendar** - Add event to Google Calendar
5. **Send Invites** - Email room invites to contacts

---

## 📞 Need Help?

### Check Logs
```bash
# Docker
docker-compose logs -f backend
docker-compose logs -f mongo  # Check database
docker-compose logs -f redis  # Check cache

# Local
# Check terminal windows where you ran npm run dev
```

### Common Issues

| Issue | Solution |
|-------|----------|
| 502 Bad Gateway | Backend not running, check port 3001 |
| CORS errors | Check `FRONTEND_URL` in backend `.env` |
| OAuth loop | Clear browser cookies, check redirect URI |
| No sound | Check mic permissions, test in different room |
| Room not found | Check room code, ensure room created first |

---

## 🎉 You're Ready!

Visit http://localhost:3000 and start making voice calls! 🎤

---

**Pro Tips:**
- Use different browsers for testing (Chrome, Firefox, Safari)
- Open DevTools (F12) to debug issues
- Check backend logs while testing
- Test with real audio devices for best results
- Use the seed command to create test rooms quickly

Happy calling! 🚀
