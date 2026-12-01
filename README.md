# AI-Based Women Safety Monitoring and Emergency Alert System

Major project by M. Sandhya (R210960), RGUKT R.K. Valley
Guide: Dr. B. Nagaraja Naik

## Modules
1. Authentication (Firebase Auth) — signup, login, OTP, forgot password
2. Safety Score Prediction (ML - Random Forest Regressor)
3. Periodic Check-in Monitoring (APScheduler)
4. Emergency Alert (Email via smtplib + SMS/Call via Twilio)
5. AI Chatbot Assistant (NLP - TF-IDF + Cosine Similarity)
6. Nearby Safe Points (OpenStreetMap Overpass API)

## Tech Stack
- Frontend: React.js, HTML, CSS, Bootstrap
- Backend: Python, Flask
- Database: Firebase Firestore
- Auth: Firebase Authentication
- ML: scikit-learn
- Tools: VS Code, GitHub, Firebase Console, Postman

## Folder Structure
```
women-safety-system/
├── backend/
│   ├── app/
│   │   ├── routes/       -> Flask blueprints (auth, safety_score, checkin, chatbot, nearby)
│   │   ├── utils/        -> email_alert, twilio_alert, nearby_safe_points, location_utils
│   │   └── models/       -> (future: DB model helpers)
│   ├── ml_model/         -> train_safety_model.py + data/
│   ├── chatbot/          -> chatbot_engine.py + intents.json
│   ├── run.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   └── src/
│       ├── pages/        -> Signup, Login, Dashboard, SafetyScore, CheckIn, Chatbot
│       ├── components/   -> Navbar, ProtectedRoute, cards, timers
│       └── services/     -> firebase.js, api.js
└── docs/                 -> abstract, notes, screenshots
```

## Setup
1. `cd backend && python3 -m venv venv && source venv/bin/activate`
2. `pip install -r requirements.txt`
3. Copy `.env.example` to `.env` and fill in real values
4. Fill in Firebase config in `frontend/src/services/firebase.js`
5. `python run.py` to start the backend
6. `cd frontend && npx create-react-app .` (first time only) then `npm start`

## Weekly Progress
Track your guide check-ins in `docs/progress_log.md`
