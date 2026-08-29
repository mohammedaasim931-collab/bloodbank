# Smart Blood Bank System - AI Powered

A comprehensive blood bank management system with intelligent AI agent for autonomous donor matching and emergency response.

## 🌟 Features

### Core Features
- 🩸 Blood donation tracking and history
- 🔍 Smart donor search by blood group and location
- 📋 Blood request management with urgency levels
- 🏆 Gamification (points, badges, streaks)
- 📅 Blood donation event management
- 🔔 Real-time notifications
- 📊 Analytics dashboard

### 🤖 AI-Powered Features
- **Autonomous Donor Matching** - AI ranks and contacts donors automatically
- **Gemini AI Integration** - Personalized WhatsApp messages
- **Emergency Response** - Automated calls for urgent cases
- **Voice Call AI** - Browser-based conversational AI with donors
- **Predictive Analytics** - Demand forecasting and insights
- **Admin Oversight** - AI asks permission before auto-proceeding

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- MongoDB 5+
- Twilio Account (for WhatsApp & calls)
- Google Gemini API key

### Installation

1. **Clone the repository**
   ```bash
   cd smartbloodbank
   ```

2. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

4. **Start MongoDB**
   ```bash
   # Make sure MongoDB is running
   mongosh
   ```

5. **Start the backend**
   ```bash
   cd backend
   npm run dev
   ```

6. **Open the frontend**
   - Open `frontend/index.html` in your browser
   - Or use a live server

### Default Admin Login
- Username: `admin`
- Password: `123456789`
- ⚠️ **Change immediately after first login!**

## 📖 Documentation

- [Quick Start Guide](QUICK_START.md) - Detailed setup instructions
- [Security Alert](SECURITY_ALERT.md) - **READ THIS FIRST!**

## 🏗️ Architecture

### Backend (Node.js + Express)
- **Models**: User, BloodRequest, Donation, Event, Notification, AiLog
- **Services**: 
  - `aiAgent.js` - Autonomous request handling
  - `geminiService.js` - AI message generation
  - `whatsappService.js` - WhatsApp notifications
  - `callService.js` - Emergency voice calls

### Frontend (Vanilla JS)
- Single-page application
- Responsive design
- Real-time updates
- Voice AI integration

### AI Workflow
```
Blood Request Created
    ↓
AI Agent Activates
    ↓
Ranks Eligible Donors
    ↓
Notifies Admin (WhatsApp)
    ↓
[Wait for approval OR Auto-proceed]
    ↓
Contacts Donors Sequentially
    ↓
Donor Responds YES/NO
    ↓
Match Found → Notify Admin & Receiver
```

## 🔒 Security

⚠️ **IMPORTANT**: See [SECURITY_ALERT.md](SECURITY_ALERT.md) for critical security steps.

- Never commit `.env` files
- Rotate API keys regularly
- Use strong passwords
- Enable 2FA on Twilio/Google accounts

## 🧪 Testing

### Test the AI Agent
1. Create a blood request as a user
2. Login as admin
3. Go to AI Agent section
4. Watch the AI activity logs
5. Test WhatsApp notifications
6. Test voice call feature

### Test Blood Donation
1. Login as a user (age 18+)
2. Go to "Donate" section
3. Click "Donate Blood Now"
4. View generated certificate

## 📊 Tech Stack

- **Backend**: Node.js, Express, MongoDB, Mongoose
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **AI**: Google Gemini API
- **Communications**: Twilio (WhatsApp + Voice)
- **Authentication**: JWT, bcrypt

## 🤝 Contributing

1. Never commit sensitive data
2. Follow the existing code style
3. Test before submitting
4. Update documentation

## 📝 License

MIT License - Feel free to use for educational purposes

## 🐛 Known Issues

- Voice AI requires microphone permissions
- WhatsApp sandbox has rate limits
- Demo OTP system (replace with SMS gateway for production)

## 🔮 Future Enhancements

- [ ] Mobile app (React Native)
- [ ] SMS notifications backup
- [ ] Blood bank inventory management
- [ ] Hospital integrations
- [ ] Multi-language support
- [ ] Advanced analytics dashboard

## 💡 How AI Works

### Gemini AI
- Generates personalized donor messages
- Creates case summaries for admin
- Provides demand forecasting

### Voice AI
- Browser-based conversation
- Intent detection (AGREED/DECLINED/BUSY)
- Real-time transcription
- Syncs outcomes to backend

### Autonomous Agent
- Smart donor ranking algorithm
- Timer-based escalation
- Admin approval workflow
- Comprehensive activity logging

---

**Built with ❤️ for saving lives**

## Support

For issues or questions, check the troubleshooting section in [QUICK_START.md](QUICK_START.md)
