# 🎯 AI-Based Interview Guider System

A comprehensive, production-grade AI-powered interview practice platform with real-time feedback on facial expressions, body posture, voice communication, and answer quality.

## 🏗️ Architecture

```
┌──────────────┐    ┌──────────────┐    ┌──────────────────┐
│   React.js   │───▶│  Express.js  │───▶│  MongoDB Atlas   │
│   Frontend   │    │  REST API    │    │  (Free Tier M0)  │
│              │    │              │    └──────────────────┘
│ • face-api.js│    │ • JWT Auth   │    ┌──────────────────┐
│ • MediaPipe  │    │ • Whisper API│───▶│  OpenAI Whisper   │
│ • Web Audio  │    │ • Gemini API │    │  (Speech-to-Text) │
│ • Webcam     │    │ • Multer     │    └──────────────────┘
└──────────────┘    └──────────────┘    ┌──────────────────┐
                                        │  Google Gemini    │
                                        │  (Answer Scoring) │
                                        └──────────────────┘
```

### AI Models Used
| Model | Purpose | Runs On |
|-------|---------|---------|
| OpenAI Whisper API | Speech-to-Text transcription | Backend |
| Google Gemini 1.5 Flash | Answer quality evaluation | Backend |
| face-api.js | Facial emotion detection | Browser |
| MediaPipe Pose | Posture/body alignment | Browser |
| Web Audio API + FFT | Voice tone analysis | Browser |

### Scoring Weights
- **Answer Quality**: 40%
- **Voice & Communication**: 20%
- **Posture**: 20%
- **Facial Confidence**: 20%

---

## 📁 Folder Structure

```
interview-guider/
├── backend/
│   ├── config/db.js              # MongoDB connection
│   ├── controllers/              # Route handlers (6 files)
│   ├── middleware/                # Auth + error handling
│   ├── models/                   # Mongoose schemas (6 files)
│   ├── routes/                   # Express routes (5 files)
│   ├── services/                 # Whisper, Gemini, ScoreAggregator
│   ├── seeds/seed.js             # Admin + sample questions
│   ├── utils/generateToken.js    # JWT helpers
│   ├── server.js                 # Express app entry
│   └── .env                      # Environment variables
│
├── frontend/
│   ├── public/models/            # face-api.js weight files
│   ├── src/
│   │   ├── api/axios.js          # Axios instance + interceptors
│   │   ├── context/AuthContext   # Global auth state
│   │   ├── components/           # Reusable UI (5 files)
│   │   ├── pages/                # All pages (8 + 4 admin)
│   │   ├── hooks/                # AI analysis hooks (4 files)
│   │   ├── utils/scoreHelpers    # Score calculation utils
│   │   ├── App.jsx               # React Router setup
│   │   └── main.jsx              # Entry point
│   └── .env                      # Frontend env vars
│
└── README.md
```

---

## 🚀 Local Setup Guide

### Prerequisites
- Node.js v18+ and npm
- Modern browser (Chrome recommended)
- MongoDB Atlas account (free)
- OpenAI API key
- Google Gemini API key

### Step 1 — MongoDB Atlas (Free)
1. Go to [https://cloud.mongodb.com](https://cloud.mongodb.com)
2. Create free account → New Project → Free Cluster (M0)
3. Cluster name: **InterviewGuider**
4. Create DB user: Database Access → Add User → save credentials
5. Allow IP: Network Access → Add IP → **Allow from anywhere**
6. Get connection string: Connect → Drivers → copy URI
7. Replace `<password>` with your DB user password
8. Paste in `backend/.env` as `MONGODB_URI`

### Step 2 — OpenAI API Key (Whisper)
1. Go to [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Create new key → copy → paste in `backend/.env` as `OPENAI_API_KEY`
> Whisper costs ~$0.006/minute — very cheap

### Step 3 — Google Gemini API Key (Free)
1. Go to [https://makersuite.google.com/app/apikey](https://makersuite.google.com/app/apikey)
2. Create API key → copy → paste in `backend/.env` as `GEMINI_API_KEY`
> Gemini 1.5 Flash is completely FREE with generous limits

### Step 4 — Download face-api.js Models
1. Go to [face-api.js weights](https://github.com/justadudewhohacks/face-api.js/tree/master/weights)
2. Download these files into `frontend/public/models/`:
   - `tiny_face_detector_model-weights_manifest.json`
   - `tiny_face_detector_model-shard1`
   - `face_expression_model-weights_manifest.json`
   - `face_expression_model-shard1`

### Step 5 — Install & Run

```bash
# Terminal 1 — Backend
cd interview-guider/backend
npm install
npm run seed          # Creates admin + 20 sample questions
npm run dev           # Runs on http://localhost:5000

# Terminal 2 — Frontend
cd interview-guider/frontend
npm install
npm run dev           # Runs on http://localhost:5173
```

### Step 6 — Login
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@interview.com | Admin@123 |
| Candidate | Register new account on /register | — |

---

## 📡 API Routes

### Auth
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | /api/auth/register | Public | Register new user |
| POST | /api/auth/login | Public | Login, returns JWT |
| GET | /api/auth/me | Private | Get current profile |

### Interview
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | /api/interview/create | Candidate | Create interview session |
| POST | /api/interview/upload-audio | Private | Upload audio → Whisper |
| POST | /api/interview/score-answer | Private | Score answer → Gemini |
| PUT | /api/interview/:id/end | Private | End interview |
| GET | /api/interview/:id | Private | Get interview details |

### Questions
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | /api/questions | Private | Filtered questions |
| GET | /api/questions/all | Admin | All questions |
| POST | /api/questions | Admin | Add question |
| PUT | /api/questions/:id | Admin | Update question |
| DELETE | /api/questions/:id | Admin | Delete question |

### Results
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | /api/results | Private | Store result |
| GET | /api/results/user/:id | Private | User's history |
| GET | /api/results/:id | Private | Result details |
| GET | /api/results/all | Admin | All results |

### Admin
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | /api/admin/users | Admin | All users |
| PUT | /api/admin/users/:id/status | Admin | Toggle status |
| GET | /api/admin/reports | Admin | System stats |

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| Camera not working | Allow camera access in browser settings → reload |
| MongoDB connection error | Check MONGODB_URI in .env, ensure IP is whitelisted |
| Whisper API error | Verify OPENAI_API_KEY, check billing at platform.openai.com |
| Gemini API error | Verify GEMINI_API_KEY at makersuite.google.com |
| face-api.js models not loading | Ensure model files exist in `frontend/public/models/` |
| CORS errors | Backend FRONTEND_URL must match frontend origin |
| "Port already in use" | Kill process on port: `npx kill-port 5000` or `npx kill-port 5173` |

---

## 🎨 Design

- **Theme**: Dark mode (navy #0f172a)
- **Accent**: Electric blue (#3b82f6) + Purple (#8b5cf6)
- **Font**: Inter (Google Fonts)
- **UI**: Glassmorphism cards, gradient buttons, animations via Framer Motion
- **Charts**: Chart.js with dark theme configuration

---

Built with ❤️ using React, Express, MongoDB, and AI
#   A i B a s e d I n t e r v i e w G u i d e r  
 