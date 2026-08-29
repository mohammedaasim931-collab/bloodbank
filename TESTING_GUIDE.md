# 🧪 Testing Guide - Smart Blood Bank System

**Testing Session: August 28, 2026**

Follow these steps in order to test your system.

---

## Step 1: Check MongoDB

First, let's verify MongoDB is running:

```bash
# Check if MongoDB is running
mongosh --eval "db.adminCommand('ping')"
```

**Expected Output:** `{ ok: 1 }`

If MongoDB is not running:
- **Windows**: `net start MongoDB` (as Administrator)
- **Mac/Linux**: `brew services start mongodb-community` or `sudo systemctl start mongod`

---

## Step 2: Install Backend Dependencies

```bash
cd backend
npm install
```

This will install all required packages:
- express
- mongoose
- cors
- bcryptjs
- jsonwebtoken
- twilio
- dotenv

---

## Step 3: Start the Backend Server

```bash
cd backend
npm run dev
```

**Expected Output:**
```
✅ MongoDB Connected
✅ Admin account created
⏰ Next reminder run in XXX minutes
🚀 Server running on http://localhost:5000
```

**Leave this terminal open** - the server needs to keep running.

---

## Step 4: Open the Frontend

**Option A: Simple method**
1. Navigate to the `frontend` folder
2. Right-click `index.html`
3. Open with your browser (Chrome/Edge recommended)

**Option B: Using Live Server (VS Code)**
1. Install "Live Server" extension in VS Code
2. Right-click `frontend/index.html`
3. Click "Open with Live Server"

---

## Step 5: Test Admin Login

1. You should see the login page
2. Click the **Login** tab
3. Enter credentials:
   - **Username:** `admin`
   - **Password:** `123456789`
4. Click **Login**

**Expected Result:** You should be redirected to the Admin Dashboard

**✅ SUCCESS:** If you see the admin dashboard with sections like:
- Total Donors
- Total Requests
- Pending Requests
- Lives Saved
- Blood Stock chart

---

## Step 6: Test User Registration

1. Logout (or open in Incognito/Private window)
2. Click the **Register** tab
3. Fill in all fields:
   - Username: `testuser1`
   - Password: `password123`
   - Full Name: `Test User`
   - Date of Birth: Pick a date (must be 18+ to donate)
   - Blood Group: Select any (e.g., `O+`)
   - Phone: `9876543210` (10 digits, starts with 6-9)
   - City: `Mumbai`
   - Weight: `65`
4. Click **Send OTP**
5. Copy the OTP shown on screen
6. Paste it and click **Register**

**Expected Result:** "✅ Registration successful! Please login."

---

## Step 7: Test Blood Request (User Side)

1. Login with the user you just created
2. Go to **Request Blood** section (sidebar)
3. Fill in the form:
   - Blood Group: `B+`
   - City: `Mumbai`
   - Reason: `Emergency surgery needed`
   - Urgency: `Emergency`
   - Message: `Please help urgently`
4. Click **Submit Request**

**Expected Result:** "✅ Request sent to all matching donors!"

---

## Step 8: Test AI Agent (Admin Side)

1. Login as admin
2. Go to **AI Agent** section (sidebar)
3. You should see:
   - AI Status toggle (On/Off)
   - Pending requests count
   - Activity log
   - The blood request you just created

**Check AI Activity Log:**
- Should show "request_received" entry
- Should show "admin_notified" entry
- Should show donor ranking happening

**✅ SUCCESS:** If you see AI activity logs appearing

---

## Step 9: Test Blood Donation

1. Login as user (age 18+)
2. Go to **Donate** section
3. If eligible, click **Donate Blood Now**
4. Confirm the donation

**Expected Result:** 
- Certificate modal appears
- Shows your name, blood group, date
- Has a unique certificate ID

---

## Step 10: Test Search Donors

1. Go to **Search** section
2. Select Blood Group: `O+`
3. Enter City: `Mumbai`
4. Click **Search**

**Expected Result:** List of matching donors with:
- Name
- Blood group
- City
- Donation count
- Availability status

---

## Step 11: Check Admin Dashboard Features

Login as admin and verify these work:

### Dashboard Tab
- [ ] Shows total donors count
- [ ] Shows total requests
- [ ] Shows pending requests
- [ ] Shows blood stock bars
- [ ] Shows recent requests

### Users Tab
- [ ] Lists all registered users
- [ ] Search box filters users
- [ ] Can delete users

### Requests Tab
- [ ] Shows all blood requests
- [ ] Emergency requests highlighted
- [ ] Can approve/reject requests

### Stock Tab
- [ ] Shows blood inventory by group
- [ ] Color coded (green/yellow/red)

### AI Agent Tab
- [ ] AI autonomy toggle works
- [ ] Shows activity logs
- [ ] Shows pending requests
- [ ] Can manually trigger AI

### Analytics Tab
- [ ] Shows most requested blood group
- [ ] Shows total lives saved
- [ ] Shows month's donations

---

## 🐛 Troubleshooting

### "Cannot connect to server"
```bash
# Check if backend is running
# Look for "🚀 Server running on http://localhost:5000"
# If not, restart: cd backend && npm run dev
```

### "MongoDB Error"
```bash
# Check MongoDB status
mongosh

# If connection fails, start MongoDB service
```

### "User not found" on admin login
```bash
# Backend should auto-create admin on first run
# Check backend console for "✅ Admin account created"
# If missing, restart backend server
```

### WhatsApp not sending
- This requires valid Twilio credentials
- For now, you'll see console logs instead
- Check backend console for WhatsApp attempts

### Gemini AI not responding
- Check if GEMINI_API_KEY is set in `.env`
- Check backend console for Gemini errors
- Verify API key is valid (not expired/revoked)

---

## ✅ Test Completion Checklist

Mark these as you test:

- [ ] MongoDB connected successfully
- [ ] Backend server started
- [ ] Frontend opened in browser
- [ ] Admin login works
- [ ] User registration works
- [ ] User login works
- [ ] Blood request creation works
- [ ] AI Agent activates on new request
- [ ] AI activity logs appear
- [ ] Blood donation works
- [ ] Certificate generation works
- [ ] Donor search works
- [ ] Admin dashboard loads
- [ ] All admin sections accessible

---

## 📊 What to Check in Backend Console

When testing, watch the backend console for these messages:

**Good Signs:**
```
✅ MongoDB Connected
✅ Admin account created
[AI Agent] request_received: New emergency request...
[AI Agent] admin_notified: Admin notified...
✅ WhatsApp sent to +91...
📞 Call placed to +91...
```

**Errors to Watch For:**
```
❌ MongoDB Error: ...
❌ WhatsApp failed to ...
Gemini API error: ...
```

---

## 🎯 Success Criteria

**Your system is working if:**
1. ✅ Backend starts without errors
2. ✅ Admin can login
3. ✅ Users can register and login
4. ✅ Blood requests can be created
5. ✅ AI Agent logs show activity
6. ✅ Donations can be recorded
7. ✅ Certificates generate
8. ✅ All dashboards load

---

## 📞 Next Steps After Testing

If everything works:
1. ✅ System is functional!
2. Read `SECURITY_ALERT.md` to secure API keys
3. Change admin password from default
4. Consider deploying to production

If you find issues:
1. Check backend console for errors
2. Check browser console (F12)
3. Verify all dependencies installed
4. Ensure MongoDB is running

---

**Ready to start? Open a terminal and begin with Step 1!** 🚀
