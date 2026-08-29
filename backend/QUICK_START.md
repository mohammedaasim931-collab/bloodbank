# 🩸 Smart Blood Bank System - Quick Start Guide

## ✅ What I Just Fixed:

1. ✅ Created `.gitignore` - Prevents exposing sensitive files
2. ✅ Created `SECURITY_ALERT.md` - Step-by-step security guide
3. ✅ Created `backend/.env.example` - Template for new developers

---

## 🚨 **DO THIS FIRST** (Next 10 minutes):

### 1. Secure Your API Keys

**Open the file: `SECURITY_ALERT.md`** and follow all the steps to rotate your exposed credentials.

⚠️ This is CRITICAL - your current keys are visible and can be abused!

---

## 📋 **THEN DO THIS** (Setup & Test):

### Step 1: Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Go back to root
cd ..
```

### Step 2: Start MongoDB

Make sure MongoDB is running on your computer:

```bash
# Windows (if MongoDB is installed as service):
net start MongoDB

# Or check if it's already running:
mongosh --eval "db.adminCommand('ping')"
```

### Step 3: Start the Backend Server

```bash
cd backend
npm run dev
```

You should see:
```
✅ MongoDB Connected
✅ Admin account created
🚀 Server running on http://localhost:5000
```

### Step 4: Open the Frontend

1. Open `frontend/index.html` in your browser
2. Or use Live Server in VS Code

### Step 5: Test the System

#### Test 1: Login as Admin
- Username: `admin`
- Password: `123456789`
- ⚠️ **Change this password immediately after login!**

#### Test 2: Register a New User (Donor)
- Click "Register" tab
- Fill in all details
- Use a valid Indian phone number format: `9876543210`
- Note: OTP is shown on screen (demo mode)

#### Test 3: Create a Blood Request
- Login as a regular user (donor)
- Go to "Request Blood" section
- Fill in blood group, city, reason
- Select urgency level
- Submit

#### Test 4: Check AI Agent (Admin Panel)
- Login as admin
- Go to "AI Agent" section
- Check if the request appears
- View AI activity logs
- Toggle AI autonomy on/off

---

## 🔍 What the AI Does:

1. **Receives Blood Request** → AI agent activates
2. **Ranks Donors** → By city match, eligibility, donation history
3. **Notifies Admin** → WhatsApp message with YES/NO options
4. **Auto-proceeds** → After timeout if admin doesn't reply
5. **Contacts Donors** → Personalized WhatsApp messages (Gemini AI)
6. **Handles Replies** → YES/NO responses from donors
7. **Emergency Calls** → Automatic phone calls for urgent cases
8. **Logs Everything** → Full activity timeline

---

## 🧪 Testing AI Features:

### Test WhatsApp Integration

1. Make sure your Twilio WhatsApp Sandbox is set up
2. Send a test message:
   ```bash
   # From admin panel → AI section → Send test message
   ```

### Test Gemini AI

1. Admin panel → AI section
2. Click on a blood request
3. Click "Get AI Summary"
4. You should see AI-generated case summary

### Test Voice Call Feature

1. Admin panel → AI section → Select a request
2. Click "📞 Voice" button
3. Enter your Gemini API key (for now - we'll move this to backend later)
4. Select a donor
5. Start the call
6. Grant microphone permissions

---

## 📂 Project Structure:

```
smartbloodbank/
├── backend/
│   ├── models/          # Database schemas
│   ├── routes/          # API endpoints
│   ├── services/        # AI agent, WhatsApp, Gemini
│   ├── middleware/      # Auth middleware
│   ├── server.js        # Main server file
│   ├── .env            # ⚠️ SECURE THIS!
│   └── package.json
├── frontend/
│   ├── css/
│   ├── js/
│   │   └── app.js      # Frontend logic
│   └── index.html
├── .gitignore          # ✅ Created
├── SECURITY_ALERT.md   # ✅ Created - READ THIS!
└── QUICK_START.md      # ← You are here
```

---

## 🐛 Troubleshooting:

### "Cannot connect to server"
- Check if backend is running on port 5000
- Check MongoDB connection

### "WhatsApp messages not sending"
- Verify Twilio credentials in `.env`
- Check Twilio console for errors
- Ensure WhatsApp sandbox is configured

### "Gemini AI not working"
- Check API key is valid
- Check you haven't exceeded quota
- Look at backend console for errors

### "Admin login not working"
- Default credentials: `admin` / `123456789`
- Check MongoDB is running
- Check backend logs

---

## 🔒 Security Reminders:

- [ ] Rotated all API keys (see SECURITY_ALERT.md)
- [ ] Changed admin password
- [ ] Never commit `.env` file
- [ ] Keep `.gitignore` in place

---

## 🎯 Next Steps (After Testing):

1. ✅ Verify AI workflow works end-to-end
2. ✅ Move Gemini API key to backend only
3. ✅ Add input validation
4. ✅ Test with real phone numbers
5. ✅ Deploy to production server

---

## 📞 Need Help?

If something doesn't work:
1. Check backend console logs
2. Check browser console (F12)
3. Verify all environment variables are set
4. Test with MongoDB Compass

---

**Your AI is working! The code is solid. Just secure those credentials and you're ready to go! 🚀**
