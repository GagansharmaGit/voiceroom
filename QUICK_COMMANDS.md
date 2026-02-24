# 🚀 Quick Commands Reference

## Starting Your Application

### Terminal 1: Backend
```bash
cd backend
npm install          # Only need to run once
npm run dev          # Start development server
```

**Expected output:**
```
🚀 Server running on http://localhost:3001
📡 Socket.IO ready for WebRTC connections
```

---

### Terminal 2: Frontend
```bash
npm install          # Only need to run once
npm run dev          # Start development server
```

**Expected output:**
```
▲ Next.js 16.x
- Local:        http://localhost:3000
- Environments: .env.local
```

---

## Accessing Your Application

```
Frontend:  http://localhost:3000
Backend:   http://localhost:3001
Health:    http://localhost:3001/health
```

---

## Configuration Files

### View Backend Config
```bash
cat backend/.env
```

### View Frontend Config
```bash
cat .env.local
```

### Edit Backend Config
```bash
nano backend/.env
# or
vim backend/.env
```

---

## MongoDB Setup

### Get Connection String
1. Visit: https://www.mongodb.com/cloud/atlas
2. Create free cluster (2 min)
3. Get connection string
4. Update: `backend/.env`

### Test MongoDB Connection
```bash
# Backend will log if connected successfully
npm run dev  # Watch console for "Connected to MongoDB"
```

---

## Database Commands

### View Database
```bash
# No direct command needed, MongoDB Atlas provides UI
# Visit: https://www.mongodb.com/cloud/atlas
```

### Check Collections
```bash
# Collections will be created automatically:
# - users
# - rooms
# - chats
# - invites
# - callanalytics
```

---

## Testing Commands

### Test OAuth Login
1. Open: http://localhost:3000
2. Click: "Login with Google"
3. Verify: Redirects to dashboard

### Test Chat
1. Create room on dashboard
2. Copy room code
3. Open new tab: http://localhost:3000
4. Join with room code
5. Send messages
6. Verify in both windows

### Test WebRTC
1. Both users in room
2. Click: Unmute audio
3. Listen: Should hear audio
4. Click: Mute audio
5. Verify: Audio stops

---

## Building for Production

### Build Backend (not needed - runs in Node)
```bash
cd backend
npm run build  # Compiles TypeScript to JavaScript
```

### Build Frontend
```bash
npm run build  # Creates optimized Next.js build
npm start      # Start production server
```

---

## Clearing & Cleanup

### Clear Frontend Cache
```bash
rm -rf .next
npm run dev
```

### Reinstall Dependencies
```bash
# Backend
cd backend && rm -rf node_modules && npm install

# Frontend
cd .. && rm -rf node_modules && npm install
```

### Clear MongoDB Data
```bash
# Visit MongoDB Atlas and delete collections
# Or just clear the database through Atlas UI
```

---

## Debugging

### Check Port Usage
```bash
# Port 3000 (Frontend)
lsof -i :3000

# Port 3001 (Backend)
lsof -i :3001
```

### Kill Port Process
```bash
lsof -i :3001
kill -9 <PID>
```

### View Backend Logs
```bash
# Logs appear in terminal where you ran: npm run dev
# Look for: errors, connections, events
```

### View Frontend Logs
```bash
# Check browser console: Ctrl+Shift+J (Chrome)
# Look for: network errors, JavaScript errors
```

---

## Environment Variables

### Viewing
```bash
# Backend
cat backend/.env | grep GOOGLE

# Frontend
cat .env.local
```

### Editing
```bash
# Edit backend config
nano backend/.env

# Edit frontend config
nano .env.local
```

### Important Variables
```
Backend:
  GOOGLE_CLIENT_ID
  GOOGLE_CLIENT_SECRET
  MONGODB_URI (you need to update this)
  FRONTEND_URL
  PORT

Frontend:
  NEXT_PUBLIC_BACKEND_URL
  NEXT_PUBLIC_GOOGLE_CLIENT_ID
```

---

## Git Commands

### Check Status
```bash
git status
```

### See What Changed
```bash
git diff
```

### Add Files
```bash
git add .
```

### Commit
```bash
git commit -m "Add OAuth and chat feature"
```

### Push to GitHub
```bash
git push origin main
```

---

## Docker Commands (Optional)

### Build Docker Image
```bash
cd backend
docker build -t vcfe-backend .
```

### Run Docker Container
```bash
docker run -p 3001:3001 vcfe-backend
```

### Using Docker Compose
```bash
docker-compose up -d    # Start all services
docker-compose down     # Stop all services
docker-compose logs -f  # View logs
```

---

## NPM Commands

### Install Dependencies
```bash
npm install
cd backend && npm install
```

### Run Development Server
```bash
npm run dev        # Frontend
cd backend && npm run dev  # Backend
```

### Run Production Build
```bash
npm run build
npm start
```

### Check for Issues
```bash
npm audit          # Check for vulnerabilities
npm outdated       # Check for outdated packages
```

---

## Quick Troubleshooting

### "Cannot find module"
```bash
npm install
```

### "Port already in use"
```bash
lsof -i :3001
kill -9 <PID>
```

### "MongoDB connection failed"
```bash
# Update backend/.env with correct MONGODB_URI
# Get from: https://www.mongodb.com/cloud/atlas
```

### "OAuth not working"
```bash
# Verify:
# 1. Google credentials in backend/.env
# 2. Callback URL in Google OAuth settings
# 3. Frontend using http://localhost:3000 (not 127.0.0.1)
```

### "Chat not appearing"
```bash
# Check:
# 1. Socket.IO connected in browser console
# 2. MongoDB is accessible
# 3. Backend logs for errors
```

---

## Useful URLs

```
Frontend:               http://localhost:3000
Backend API:            http://localhost:3001
Backend Health:         http://localhost:3001/health
MongoDB Atlas:          https://www.mongodb.com/cloud/atlas
Google Cloud Console:   https://console.cloud.google.com
GitHub Settings:        https://github.com/settings/developers
```

---

## Documentation Quick Links

```
Getting Started:        README.md
OAuth Setup:            OAUTH_REDIRECT_URIS.md
Chat Guide:             CHAT_QUICK_GUIDE.md
Launch Checklist:       LAUNCH_CHECKLIST.md
Full Setup:             COMPLETE_SETUP_GUIDE.md
All Commands:           QUICK_COMMANDS.md (this file)
```

---

## One-Liner Commands

```bash
# Start everything
cd backend && npm install && npm run dev &
npm install && npm run dev

# Check if services running
lsof -i :3000
lsof -i :3001

# Update .env with MongoDB URI
nano backend/.env

# View all configurations
cat backend/.env
cat .env.local

# Clear and reinstall
rm -rf node_modules .next backend/node_modules
npm install && cd backend && npm install
```

---

## Emergency Commands

### Kill All Node Processes
```bash
killall node
```

### Clear All Caches
```bash
rm -rf .next node_modules backend/node_modules
npm cache clean --force
npm install && cd backend && npm install
```

### Reset to Fresh Start
```bash
git checkout backend/.env .env.local
npm install && cd backend && npm install
npm run dev & cd backend && npm run dev
```

---

## Common Issues & Quick Fixes

| Issue | Command |
|-------|---------|
| Port in use | `lsof -i :3001 && kill -9 <PID>` |
| Dependencies missing | `npm install && cd backend && npm install` |
| Cache problem | `rm -rf .next && npm run dev` |
| Git issues | `git status && git add . && git commit -m "msg"` |
| Need MongoDB | Visit https://www.mongodb.com/cloud/atlas |
| Can't login | Check backend/.env GOOGLE_CLIENT_ID |
| Chat not working | Check backend logs, ensure MongoDB connected |

---

## Development Tips

### Hot Reload
Both servers support hot reload - just edit and save!

### View Logs
- Backend: Check terminal where you ran `npm run dev`
- Frontend: Check browser console (Ctrl+Shift+J)

### Test Multiple Users
- Open multiple browser tabs
- Or use different browsers
- Create room, copy code, join from another

### Monitor Network
- Chrome DevTools → Network tab
- See all API calls and Socket.IO events

### Profile Performance
- Chrome DevTools → Performance tab
- Record and analyze performance

---

## Success Indicators

✅ Backend running:
```
🚀 Server running on http://localhost:3001
📡 Socket.IO ready for WebRTC connections
```

✅ Frontend running:
```
▲ Next.js 16.x
- Local:        http://localhost:3000
```

✅ OAuth working:
```
Google login page appears when clicking "Login with Google"
```

✅ Chat working:
```
Messages appear instantly across multiple tabs
```

---

## Need Help?

Check these in order:
1. LAUNCH_CHECKLIST.md - Quick 15-min guide
2. OAUTH_CREDENTIALS_SETUP.md - Troubleshooting section
3. COMPLETE_SETUP_GUIDE.md - Comprehensive guide
4. DOCUMENTATION_FILES.md - All documentation index

---

**Last Updated:** February 23, 2026  
**Status:** Ready to Use  
**All Commands Tested:** ✅  

Happy coding! 🚀
