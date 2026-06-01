# Quick Start Guide - RedOrrange

## 🚀 Get Running in 5 Minutes

### Prerequisites
- Python 3.8+
- Node.js 14+
- Git

### Step 1: Clone/Extract Project
```bash
cd redorrange
```

### Step 2: Setup Backend

```bash
cd backend

# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Setup environment
cp .env.example .env

# Create database
python
>>> from app import create_app, db
>>> app, _ = create_app()
>>> with app.app_context():
...     db.create_all()
>>> exit()

# Run server
python run.py
```

✅ Backend running on http://localhost:5000

### Step 3: Setup Frontend (New Terminal)

```bash
cd frontend

# Install dependencies
npm install

# Create environment file
echo REACT_APP_API_URL=http://localhost:5000/api > .env
echo REACT_APP_SOCKET_URL=http://localhost:5000 >> .env

# Start development server
npm start
```

✅ Frontend running on http://localhost:3000

## 📱 Test the App

1. **Signup**
   - Open http://localhost:3000
   - Click "Sign up"
   - Enter phone: +256701234567
   - Enter code: 123456 (demo code)
   - Set name and password
   - Create account

2. **Add Contact**
   - Click "Add Contact"
   - Enter another phone number
   - Give it a name
   - Send message

3. **Real-time Features**
   - Type and see typing indicator
   - Send message and see delivery
   - Add emoji reactions
   - Create status

## 🔑 Important Configuration

### African Talking (SMS)
In `backend/.env`, add:
```
AFRICAN_TALKING_USERNAME=your-username
AFRICAN_TALKING_API_KEY=your-api-key
```

Without this, SMS verification will be skipped (demo mode).

### Database
- **Development**: Uses SQLite (automatic)
- **Production**: Requires PostgreSQL

```
DATABASE_URL=postgresql://user:password@localhost:5432/redorrange
```

## 🛑 Troubleshooting

### Port 5000 Already in Use
```bash
# Find and kill process
lsof -ti:5000 | xargs kill -9  # macOS/Linux
```

### Module Not Found
```bash
# Backend
pip install -r requirements.txt

# Frontend
npm install
```

### Database Error
```bash
# Remove old database
rm redorrange.db
# Recreate (see Step 2 above)
```

## 📚 Full Documentation

- **Backend**: See `backend/SETUP.md`
- **Frontend**: See `frontend/SETUP.md`
- **API**: See `README.md` (API Documentation section)

## 🚀 Next Steps

1. Customize styling in `frontend/src/App.css`
2. Add more features to `backend/app/routes/`
3. Deploy to production
4. Add voice/video calls with WebRTC
5. Implement group chats

## 📞 Features

✅ Real-time messaging
✅ Message reactions
✅ Message editing
✅ Typing indicators
✅ QR code sharing
✅ Contact management
✅ Status updates
✅ Message delivery tracking
✅ User authentication
✅ Phone-based signup

## 🔒 Security

- JWT authentication
- Password hashing
- CORS protection
- Secure session management
- Rate limiting ready
- HTTPS/SSL ready

---

**You're all set!** 🎉

Start building amazing features! 🚀
