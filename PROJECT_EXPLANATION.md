# AI-Powered Interview Simulator — Complete Project Explanation

## 1. Project Overview

The AI-Powered Interview Simulator is a full-stack web application that simulates real job interviews using artificial intelligence. It provides candidates with a realistic mock interview experience where they face the webcam, answer questions verbally, and receive comprehensive AI-generated feedback on both their spoken answers and non-verbal behavior (facial expressions, posture, voice clarity, eye contact).

The system combines three major technology layers:
- A **React frontend** for the real-time interview interface
- A **Node.js/Express backend** for API logic, authentication, and AI orchestration
- A **Python FastAPI ML microservice** that runs trained machine learning models for behavioral scoring

The goal is to help job seekers improve their interview skills by receiving detailed, recruiter-grade feedback after every practice session.

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite)                      │
│                                                                     │
│  ┌──────────┐  ┌──────────────┐  ┌───────────┐  ┌───────────────┐  │
│  │  Auth    │  │  Interview   │  │  Feedback  │  │   Dashboard   │  │
│  │  Pages   │  │  Room Page   │  │   Page     │  │    Page       │  │
│  └──────────┘  └──────┬───────┘  └───────────┘  └───────────────┘  │
│                       │                                             │
│    ┌──────────────────┼──────────────────────────┐                  │
│    │   AI Analysis Hooks (Real-Time Processing)  │                  │
│    │  ┌────────────┐ ┌────────────┐ ┌──────────┐ │                  │
│    │  │useFace     │ │usePosture  │ │useVoice  │ │                  │
│    │  │Analysis    │ │Analysis    │ │Analysis  │ │                  │
│    │  └────────────┘ └────────────┘ └──────────┘ │                  │
│    │  ┌────────────┐ ┌────────────┐ ┌──────────┐ │                  │
│    │  │useFace     │ │useEyeGaze  │ │useLive   │ │                  │
│    │  │Detection   │ │            │ │Transcrip.│ │                  │
│    │  └────────────┘ └────────────┘ └──────────┘ │                  │
│    └─────────────────────────────────────────────┘                  │
└─────────────────────────┬───────────────────────────────────────────┘
                          │  REST API (Axios + JWT)
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    BACKEND (Node.js + Express)                      │
│                                                                     │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────────────┐   │
│  │ Auth        │  │ Interview    │  │ Result Controller        │   │
│  │ Controller  │  │ Controller   │  │ (saves scores to DB)     │   │
│  └─────────────┘  └──────┬───────┘  └────────────┬─────────────┘   │
│                          │                        │                  │
│               ┌──────────▼──────────┐  ┌─────────▼──────────────┐  │
│               │   Gemini Service    │  │   Score Aggregator     │  │
│               │ (Answer Evaluation) │  │  (Weighted Scoring)    │  │
│               └─────────────────────┘  └─────────┬──────────────┘  │
│                                                   │                  │
│                                        ┌──────────▼──────────────┐  │
│                                        │   ML Service Client     │  │
│                                        │ (calls Python service)  │  │
│                                        └──────────┬──────────────┘  │
└───────────────────────────────────────────────────┼─────────────────┘
                          │                          │
                          ▼                          ▼
                  ┌──────────────┐        ┌──────────────────────┐
                  │   MongoDB    │        │  ML Engine (Python)  │
                  │  (Database)  │        │  FastAPI + Scikit-    │
                  │              │        │  Learn Models         │
                  └──────────────┘        └──────────────────────┘
```

---

## 3. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 18, Vite | UI framework and build tool |
| Styling | TailwindCSS | Utility-first CSS framework |
| Animations | Framer Motion | Page transitions and micro-animations |
| Charts | Chart.js, react-chartjs-2 | Dashboard score charts |
| Webcam | react-webcam | Browser camera access |
| Face/Pose AI | MediaPipe Tasks Vision | Face landmarks, body pose detection |
| Backend | Node.js, Express.js | REST API server |
| Database | MongoDB, Mongoose | Data persistence |
| Authentication | JWT (jsonwebtoken), bcryptjs | Token-based auth with password hashing |
| Security | Helmet, express-rate-limit, xss-clean, express-mongo-sanitize | API security middleware |
| AI Evaluation | Google Gemini API | LLM-based answer quality scoring |
| ML Engine | Python, FastAPI, Scikit-Learn | Behavioral score prediction |
| ML Models | GradientBoostingRegressor | Voice, facial, posture score models |
| Transcription | Deepgram API / Web Speech API / Whisper | Speech-to-text |

---

## 4. Database Schema (MongoDB)

### 4.1 User Model
Stores registered users with bcrypt-hashed passwords and role-based access.

| Field | Type | Description |
|-------|------|-------------|
| name | String | User's full name (2-50 chars) |
| email | String | Unique email address |
| password | String | bcrypt hashed (salt rounds: 12), hidden from queries |
| role | String | "candidate" or "admin" |
| isActive | Boolean | Account activation status |

Password is automatically hashed before saving using a Mongoose `pre('save')` middleware hook. The `comparePassword()` method uses `bcrypt.compare()` to verify login credentials.

### 4.2 Question Model
Stores interview questions categorized by type, difficulty, and role.

| Field | Type | Description |
|-------|------|-------------|
| text | String | The question text |
| category | String | "HR", "Technical", or "Communication" |
| difficulty | String | "Easy", "Medium", or "Hard" |
| role | String | Target job role (e.g., "SDE", "General") |
| isCustom | Boolean | Whether user-created |

### 4.3 Interview Model
Represents a single interview session.

| Field | Type | Description |
|-------|------|-------------|
| userId | ObjectId → User | The candidate taking the interview |
| type | String | Interview category |
| difficultyLevel | String | Difficulty setting |
| role | String | Target role |
| status | String | "in-progress" or "completed" |
| questions | [ObjectId → Question] | Array of question references |
| startedAt | Date | When interview began |
| completedAt | Date | When interview finished |

### 4.4 Score Model
The most complex model — stores comprehensive evaluation data.

| Field | Type | Description |
|-------|------|-------------|
| noFeedback | Boolean | True if auto-submitted (face out of frame) |
| noFeedbackReason | String | "out_of_frame", "interrupted", "other" |
| facialScore | Number (0-100) | ML-predicted facial expression score |
| postureScore | Number (0-100) | ML-predicted posture score |
| voiceScore | Number (0-100) | ML-predicted voice clarity score |
| answerScore | Number (0-100) | Gemini API answer quality score |
| overallScore | Number (0-100) | Final weighted composite score |
| categoryScores | Object | { answerQuality, deliveryConfidence, communicationClarity, nonVerbalPresence } |
| confidenceLevel | String | "Low", "Medium", or "High" |
| strengths | [String] | AI-identified candidate strengths |
| weaknesses | [String] | AI-identified improvement areas |
| riskFlags | [String] | Behavioral warning flags |
| improvementSuggestions | [String] | Actionable coaching tips |
| recruiterSummary | String | Professional paragraph summarizing performance |
| feedback | [Object] | Per-category feedback messages |
| perQuestionScores | [Object] | Per-question scores, transcription, feedback, improvements, suggested answers |

### 4.5 Result Model
Links an interview session to its score.

| Field | Type | Description |
|-------|------|-------------|
| interviewId | ObjectId → Interview | The interview session |
| userId | ObjectId → User | The candidate |
| scoreId | ObjectId → Score | The evaluation |
| date | Date | Completion timestamp |

---

## 5. Frontend — Detailed Module Explanation

### 5.1 Authentication (Login.jsx, Register.jsx)

**Registration Flow:**
1. User enters name, email, password, and confirm password
2. Frontend validates: password minimum 8 characters, must contain uppercase letter, number, and special character (!@#$%^&*)
3. Passwords must match
4. API call to `POST /api/auth/register`
5. Backend validates with express-validator, checks for duplicate email, hashes password with bcrypt (12 salt rounds), creates user with role "candidate"
6. JWT token is generated and returned
7. User is automatically logged in and redirected to Home page

**Login Flow:**
1. User enters email and password
2. Backend finds user, compares password hash, checks isActive status
3. Returns JWT token on success
4. Token is stored in localStorage via AuthContext
5. Admin users are redirected to `/admin`, candidates to `/`

### 5.2 Protected Routes (ProtectedRoute.jsx)

Every sensitive page is wrapped in `<ProtectedRoute allowedRoles={['candidate']}>`. This component:
- Shows a loading spinner while checking auth state
- Redirects to `/login` if not authenticated
- Shows "Access Denied" if the user's role doesn't match `allowedRoles`

### 5.3 Interview Configuration (SelectInterview.jsx)

Users configure their interview by selecting:
1. **Interview Type:** Technical, HR, or Communication (3 cards with icons)
2. **Difficulty Level:** Easy, Medium, or Hard (color-coded cards)
3. **Target Role:** Optional free-text (e.g., "SDE", "Product Manager")
4. **Question Count:** 1 to 3 questions (clamped via min/max)
5. **Custom Questions:** Optional text input to add specific questions they want to be asked

The Start button is disabled until both type and difficulty are selected. Configuration is passed to the Instructions page via React Router's `location.state`.

### 5.4 Interview Room (InterviewRoom.jsx) — The Core Component

This is the largest and most complex component (~1300 lines). It manages the entire real-time interview experience.

#### Phase State Machine

The interview progresses through a strict state machine:

```
LOADING → PREPARING → TRANSITION → ANSWERING → SUBMITTING → (next question or PROCESSING) → DONE
                                                                          ↓
                                                                        ERROR (with retry)
```

**Phase 1 — LOADING:** Camera/microphone permissions are requested. Questions are fetched from the backend via `POST /api/interview/create`. The backend queries MongoDB for random questions matching the selected type and difficulty. If no questions exist, the autoSeeder creates default ones.

**Phase 2 — PREPARING:** A full-screen overlay shows the current question text, a 30-second countdown timer with circular SVG progress ring, a motivational quote, and a "Start Recording Now" button. The user reads and prepares their answer.

**Phase 3 — TRANSITION:** An 800ms blur/scale transition between phases for cinematic effect.

**Phase 4 — ANSWERING:** This is where all AI analysis runs simultaneously:
- `useFaceAnalysis` → Detects facial landmarks and classifies emotions (Happy, Neutral, Surprised, etc.) using MediaPipe FaceLandmarker with face blendshapes
- `usePostureAnalysis` → Detects body pose landmarks and measures head tilt angle and shoulder levelness using MediaPipe Pose
- `useVoiceAnalysis` → Analyzes the audio stream for words-per-minute (WPM), filler word count ("um", "uh", "like"), pause duration, pitch variance, and mute detection
- `useLiveTranscription` → Streams audio to Deepgram API for real-time speech-to-text transcription with Web Speech API fallback
- `useRecorder` → Records audio via MediaRecorder API for Whisper post-processing
- `useFaceDetection` → Monitors face presence to detect if the candidate leaves the frame
- `useEyeGaze` → Detects head turning away from camera and shows "Look at Camera" alert

The analytics sidebar displays in real-time:
- Biometric scores (Expression, Posture, Voice, Confidence) with color-coded values
- Current detected emotion label
- Voice waveform visualization (24 animated bars)
- Voice metrics (WPM, fillers, pauses)
- Microphone status (Recording/Muted/Idle)
- Live transcript with blinking cursor

A 60-second countdown timer is displayed. When it expires OR the user clicks "End Answer & Next", the answer is submitted.

**Phase 5 — SUBMITTING:** All AI analysis hooks stop. Scores are captured from refs (not state, to avoid stale closures). The audio recording blob is collected. An asynchronous LLM evaluation promise is fired in the background (doesn't block the user). Data is accumulated in state arrays.

**Phase 6 — PROCESSING:** After the last question, all accumulated evaluation promises are resolved via `Promise.all()`. The complete payload is sent to `POST /api/results`. A processing overlay with spinner and progress bar is shown. On success, the user is redirected to the Feedback page.

#### Face Detection & Auto-Submit System

The `useFaceDetection` hook is a critical safety feature:

1. It runs a detection loop at ~2 FPS using `requestAnimationFrame` + 500ms throttle
2. MediaPipe FaceLandmarker detects 468 facial landmarks
3. An `analyzeFaceQuality()` function computes:
   - Landmark completeness (what % of 468 landmarks detected)
   - Face size in frame (x/y coordinate range)
   - Depth consistency (z-coordinate variance)
   - Overall confidence score (0-100)
   - Quality classification: "good", "partial", "poor", "none"
4. Temporal smoothing via rolling window (last 5 samples, majority vote) to prevent flicker
5. **3-second threshold:** Warning banner appears ("Please stay inside camera frame")
6. **5-second threshold:** Interview auto-submits with ALL scores set to zero. Toast message: "Interview auto-submitted: candidate moved out of frame. All scores set to 0."

When auto-submitted, the backend creates a zero-score result with `noFeedback: true`, and the feedback page shows a dedicated "No Feedback Generated" screen instead of the coaching dashboard.

#### Double-Submit Prevention

A `submittingRef` (React ref, not state) is used as a synchronous guard. The first click sets it to `true` before any async work begins. Any subsequent click exits immediately from the guard check. This prevents race conditions from rapid clicking.

### 5.5 Feedback Page (Feedback.jsx)

After completing an interview, this page displays:
1. **Hero Card** — Overall score with performance level (Exceptional/Strong/Competent/Developing)
2. **Score Breakdown** — All 4 category scores + ML model scores with visual bars
3. **Priority Roadmap** — Improvement priorities ranked by urgency
4. **Per-Question Feedback** — For each question: the transcript, answer score, detailed AI feedback, improvement bullet points, and a suggested answer tip
5. **PDF Export** — Download a PDF report of the entire evaluation
6. Navigation to Dashboard or "Practice Again"

### 5.6 Dashboard (Dashboard.jsx)

Shows historical performance:
- **Best Score Card** — Highest overall score achieved
- **Line Chart** — Score trend across all attempts over time
- **Radar Chart** — Latest attempt's breakdown (Facial, Posture, Voice, Answer)
- **Results Table** — All past interviews with date, type, difficulty, score, and "View Details" link
- Empty state with CTA when no interviews exist

---

## 6. Backend — Detailed Module Explanation

### 6.1 Server Entry Point (server.js)

The Express.js server sets up:
- **Security middleware:** Helmet (HTTP headers), CORS (frontend origin whitelist), rate limiting (200 requests/15min per IP), MongoDB sanitization (prevents NoSQL injection), XSS clean (sanitizes request body/params)
- **Body parsing:** JSON with 50MB limit (for audio blob data)
- **Compression:** gzip response compression
- **Auto-seeding:** On startup, connects to MongoDB and seeds default questions if the database is empty
- **Error logging:** `/api/log-error` endpoint captures frontend crash reports

### 6.2 Authentication Controller (authController.js)

**Register:** Validates input via express-validator rules (name 2-50 chars, valid email, password with uppercase + number + special char). Checks duplicate email. Creates user. Returns JWT token.

**Login:** Finds user by email (explicitly selecting password field which is normally hidden). Checks account active status. Compares password with bcrypt. Returns JWT token.

**JWT Generation:** Token encodes `{ userId, email, role }` with secret from environment variable.

### 6.3 Auth Middleware (authMiddleware.js)

Three middleware functions:
- `verifyToken` — Extracts Bearer token from Authorization header, verifies with jwt.verify(), loads user from DB, checks isActive, attaches user to `req.user`
- `requireAdmin` — Checks `req.user.role === 'admin'`
- `requireCandidate` — Checks `req.user.role === 'candidate'`

### 6.4 Interview Controller (interviewController.js)

**createInterview:** The question selection algorithm follows a cascading fallback strategy:
1. Insert any custom questions provided by the user
2. Fetch remaining questions matching type + difficulty + role (random via `$sample`)
3. If not enough role-specific questions → fallback to "General" role
4. If still not enough → expand to ANY difficulty
5. If database is completely empty → trigger `autoSeeder` and retry
6. If still empty after seeding → broad search across ALL categories
7. Final fallback → return 404 error

**scoreAnswer:** Receives transcription and question text. Calls `geminiService.evaluateAnswer()` which never throws — it always returns a result (Gemini API response or heuristic fallback).

### 6.5 Gemini Service (geminiService.js) — AI Answer Evaluation

This is the AI evaluation engine with a robust multi-layer fallback system:

#### Local Heuristic Engine (always available, no API needed)
Analyzes transcript locally when APIs are unavailable:
- **Content Score:** Based on word count (bonus for 80+ words), keyword overlap with question, presence of numbers/metrics
- **Clarity Score:** Penalizes filler words ("um", "uh", "like", "basically", "literally", etc.)
- **Confidence Score:** Detects assertive language ("I built", "I led", "I achieved") with negation handling
- **Overall Score:** Weighted formula — content 50% + clarity 25% + confidence 15% + filler 10%

#### API Fallback Chain
1. **Gemini Primary Key** → Try up to 3 API keys with 4 model versions each (gemini-2.5-flash → gemini-2.0-flash → gemini-1.5-flash → gemini-1.5-pro)
2. **Gemini Secondary Key** → Same retry logic with backup key
3. **Gemini Tertiary Key** → Third backup key
4. **Local Heuristic** → If all API calls fail

Each API call has:
- 25-second timeout
- Exponential backoff for rate limits (429 errors)
- Immediate fail-over for auth errors (400/401/403)
- JSON response validation with markdown stripping

The Gemini prompt instructs the AI to evaluate on: content correctness (60+ base for correct concepts), clarity, confidence, filler words, and to return structured JSON with scores 0-100.

### 6.6 Score Aggregator (scoreAggregator.js) — The Scoring Engine

This is the central scoring engine that merges all AI analysis into a recruiter-grade evaluation.

#### Step-by-Step Pipeline:

**Step A — Extract Answer Quality (from Gemini API):**
- Average `overallAnswerScore` across all questions
- Average `content_score` (relevance)
- Average `clarity_score` (communication)

**Step B — Extract Behavioral Signals (for ML):**
From the raw sensor data collected during the interview, extract 9 features:
- `wpm` — Words per minute (clamped 60-220)
- `pitch_variance` — Vocal dynamism (clamped 5-120)
- `pause_duration` — Average silence between phrases (clamped 0.1-4.0)
- `filler_count` — "um/uh/like" per minute (max 20)
- `gaze_offset` — Distance from center gaze (clamped 0-150)
- `eye_contact_pct` — Eye contact percentage (clamped 10-98)
- `emotion_confidence` — Facial expression clarity (clamped 0.2-0.99)
- `head_tilt` — Head tilt angle in degrees (clamped 0-45)
- `shoulder_shift` — Shoulder difference in pixels (clamped 0-60)

**Step C — Call ML Service:**
Send the 9 behavioral signals to the Python FastAPI service at `POST /analyze-behavior`. If the ML service is down, use the fallback heuristic scoring engine.

**Step D — Compute Category Scores:**

| Category | Weight | Formula |
|----------|--------|---------|
| Answer Quality | 45% | Gemini answer score × 0.50 + relevance × 0.30 + communication × 0.20 |
| Delivery Confidence | 25% | ML facial × 0.45 + ML voice × 0.55 (0 if no speech) |
| Communication Clarity | 20% | ML voice × 0.70 + Gemini communication × 0.30 (0 if no speech) |
| Non-Verbal Presence | 10% | ML posture × 0.55 + ML facial × 0.45 (0 if no face detected) |

**Step E — Final Weighted Score:**
```
finalScore = AQ × 0.45 + DC × 0.25 + CC × 0.20 + NVP × 0.10
```
Clamped to 0-100.

**Step F — Additional Analysis:**
- **Risk Flags:** Detected for low eye contact (<25%), high filler count (>8), extreme WPM (<70 or >220), low posture/voice scores (<25), etc.
- **Confidence Level:** "High" if score ≥ 65, min category ≥ 40, and ≤ 2 risk flags. "Low" if score < 35, min category < 20, or ≥ 4 flags. Otherwise "Medium."
- **Strengths/Weaknesses:** Generated from ML feedback and category scores
- **Improvement Suggestions:** Actionable tips based on weak categories
- **Recruiter Summary:** Professional paragraph generated from scores

### 6.7 Result Controller (resultController.js)

**storeResult:** Receives the complete interview data:
- `perQuestionData` — LLM evaluations for each question
- `facialData`, `postureData`, `voiceData` — Sensor data arrays
- `isOutOfFrame` — Flag for auto-submitted interviews

If `isOutOfFrame` is true, skips the score aggregator and creates a hardcoded zero-score result. Otherwise, calls `aggregateScores()` for the full ML-powered evaluation. Creates Score document, Result document, and marks Interview as completed.

---

## 7. ML Engine — Detailed Explanation

### 7.1 Dataset Generation (generate_dataset.py)

Generates synthetic behavioral training data with realistic distributions:
- Creates 5000+ samples with 9 input features and 3 target scores
- Features follow realistic distributions (e.g., WPM follows normal distribution centered at 130)
- Target scores are computed using domain expert formulas that simulate how a human recruiter would rate behavioral signals
- Adds controlled noise to prevent perfect correlations

### 7.2 Model Training (train_model.py)

Trains 3 separate GradientBoostingRegressor models:

**Voice Score Model:** Trained on `[wpm, pitch_variance, pause_duration, filler_count]`
**Facial Score Model:** Trained on `[gaze_offset, eye_contact_pct, emotion_confidence]`
**Posture Score Model:** Trained on `[head_tilt, shoulder_shift, gaze_offset]`

Anti-overfitting configuration:
- Max depth: 4 (shallow trees)
- Min samples per leaf: 5
- Min samples per split: 10
- Subsample: 0.75 (stochastic boosting)
- Learning rate: 0.05 (slow learning)
- Early stopping with 15 patience rounds
- 5-fold cross-validation
- Train/test performance comparison for overfitting detection

A shared StandardScaler normalizes all features before training. The trained models, scaler, and feature configuration are saved as `.joblib` files.

### 7.3 Inference Server (server.py)

FastAPI application running on port 8000.

**Startup:** Loads all 3 models + scaler from `.joblib` files.

**Endpoint: POST /analyze-behavior**

Input validation via Pydantic:
```python
class BehaviorInput(BaseModel):
    wpm: float              # Words per minute (0-300)
    pitch_variance: float   # Pitch variance in Hz (0-200)
    pause_duration: float   # Pause duration in seconds (0-10)
    filler_count: int       # Filler words per minute (0-50)
    gaze_offset: float      # Gaze offset in pixels (0-300)
    eye_contact_pct: float  # Eye contact percentage (0-100)
    emotion_confidence: float # Emotion confidence (0-1)
    head_tilt: float        # Head tilt in degrees (0-90)
    shoulder_shift: float   # Shoulder shift in pixels (0-100)
```

Processing pipeline:
1. Create feature array from input
2. Scale features using saved StandardScaler
3. Extract feature subsets for each model
4. Run voice model prediction → clip to 0-100
5. Run facial model prediction → clip to 0-100
6. Run posture model prediction → clip to 0-100
7. Generate detailed feedback for each category with specific issues and strengths
8. Determine overall confidence level
9. Return structured response with scores + feedback

Feedback generation is rule-based, analyzing each feature against optimal ranges:
- WPM 80-160 = good, <70 = too slow, >170 = too fast
- Eye contact ≥75% = strong, <50% = low
- Head tilt ≤8° = good, >20° = significant
- Filler count ≤2 = minimal, >8 = excessive

---

## 8. Complete Data Flow — End to End

### Interview Lifecycle:

```
1. User logs in → JWT token stored in browser
2. Selects interview type, difficulty, role, question count
3. Reads instructions → clicks "Start Interview"
4. Camera + microphone permissions requested
5. Backend creates Interview document + fetches random questions
6. For EACH question:
   a. Preparation phase (30s countdown)
   b. Answering phase (60s countdown):
      - MediaPipe detects face landmarks → emotion + facial score
      - MediaPipe detects body pose → head tilt + shoulder stability
      - Audio stream analyzed → WPM, fillers, pauses, pitch
      - Deepgram/Web Speech → live transcript
      - MediaRecorder → audio blob
      - Face detection monitors frame presence
   c. On submit:
      - All scores captured from refs
      - Audio blob sent to Whisper worker for transcription backup
      - Best transcript selected (Whisper vs Web Speech)
      - LLM evaluation fired in background (POST /api/interview/score-answer)
      - Frontend advances to next question
7. After last question → PROCESSING phase:
   - Wait for all LLM evaluation promises
   - Build complete payload with all accumulated data
   - POST /api/results with:
     • perQuestionData (transcripts + LLM scores)
     • facialData (per-question facial scores)
     • postureData (per-question posture scores)
     • voiceData (per-question voice metrics)
8. Backend scoreAggregator:
   - Extracts behavioral signals from sensor data
   - Calls Python ML service for voice/facial/posture predictions
   - Computes weighted category scores
   - Generates risk flags, strengths, weaknesses
   - Writes Score + Result documents to MongoDB
9. Frontend redirects to Feedback page
   - Fetches result from API
   - Renders coaching dashboard with charts, per-question feedback
10. User reviews feedback, exports PDF, or practices again
```

---

## 9. Security Implementation

| Security Feature | Implementation |
|---|---|
| Password Hashing | bcryptjs with 12 salt rounds |
| Authentication | JWT tokens with expiry verification |
| Authorization | Role-based access control (candidate/admin) |
| Input Validation | express-validator on all endpoints |
| XSS Prevention | xss-clean middleware + .escape() on user inputs |
| NoSQL Injection | express-mongo-sanitize middleware |
| Rate Limiting | 200 requests per 15 minutes per IP |
| HTTP Security | Helmet middleware (Content-Security-Policy, X-Frame-Options, etc.) |
| CORS | Whitelist-based origin validation |
| Error Handling | Centralized error handler, no stack traces in production |

---

## 10. Project Directory Structure (After Cleanup)

```
interview-guider/
├── .gitignore
├── README.md
├── PROJECT_EXPLANATION.md          ← This file
│
├── frontend/                       ← React + Vite application
│   ├── src/
│   │   ├── App.jsx                 ← Route definitions + layout
│   │   ├── main.jsx                ← React entry point
│   │   ├── index.css               ← Global styles
│   │   ├── api/
│   │   │   └── axios.js            ← Axios instance with JWT interceptor
│   │   ├── context/
│   │   │   └── AuthContext.jsx     ← Authentication state management
│   │   ├── components/
│   │   │   ├── Navbar.jsx          ← Navigation bar
│   │   │   ├── ProtectedRoute.jsx  ← Route guard component
│   │   │   ├── Timer.jsx           ← Countdown timer with SVG ring
│   │   │   ├── PerQuestionFeedback.jsx
│   │   │   ├── OverallScoreCard.jsx
│   │   │   ├── ScoreCard.jsx
│   │   │   ├── FeedbackCard.jsx
│   │   │   ├── SpeakingMetrics.jsx
│   │   │   ├── ModelScores.jsx
│   │   │   ├── PDFExportButton.jsx
│   │   │   ├── ErrorBoundary.jsx
│   │   │   ├── dashboard/          ← Dashboard sub-components
│   │   │   └── common/             ← Shared UI components
│   │   ├── hooks/
│   │   │   ├── useFaceAnalysis.js  ← Facial emotion recognition
│   │   │   ├── useFaceDetection.js ← Face presence monitoring + auto-submit
│   │   │   ├── usePostureAnalysis.js ← Body pose analysis
│   │   │   ├── useVoiceAnalysis.js ← Voice metrics (WPM, fillers, pitch)
│   │   │   ├── useEyeGaze.js       ← Eye contact / head turn detection
│   │   │   ├── useLiveTranscription.js ← Real-time speech-to-text
│   │   │   ├── useRecorder.js      ← Audio recording via MediaRecorder
│   │   │   └── useMediaStream.js   ← Camera/mic stream management
│   │   ├── pages/
│   │   │   ├── Home.jsx            ← Landing page
│   │   │   ├── Login.jsx           ← Login form
│   │   │   ├── Register.jsx        ← Registration form
│   │   │   ├── SelectInterview.jsx ← Interview configuration
│   │   │   ├── Instructions.jsx    ← Pre-interview guide
│   │   │   ├── InterviewRoom.jsx   ← Core interview interface
│   │   │   ├── Feedback.jsx        ← Post-interview coaching dashboard
│   │   │   ├── Dashboard.jsx       ← Historical performance tracker
│   │   │   ├── ProgressTracker.jsx ← Progress visualization
│   │   │   ├── NoFeedbackGenerated.jsx ← Out-of-frame result page
│   │   │   └── admin/              ← Admin panel pages
│   │   ├── services/               ← Frontend service utilities
│   │   ├── utils/                  ← Helper functions
│   │   └── workers/
│   │       └── whisperWorker.js    ← Web Worker for Whisper transcription
│   └── package.json
│
├── backend/                        ← Node.js + Express API
│   ├── server.js                   ← Express app entry point
│   ├── package.json
│   ├── .env                        ← API keys + configuration
│   ├── config/
│   │   ├── db.js                   ← MongoDB connection
│   │   └── env.js                  ← Environment variable validation
│   ├── controllers/
│   │   ├── authController.js       ← Register, login, getMe
│   │   ├── interviewController.js  ← Create interview, score answer
│   │   ├── resultController.js     ← Store/fetch results
│   │   ├── questionController.js   ← CRUD for questions
│   │   ├── goalController.js       ← Goal setting
│   │   └── adminController.js      ← Admin operations
│   ├── middleware/
│   │   ├── authMiddleware.js       ← JWT verification + RBAC
│   │   ├── errorHandler.js         ← Centralized error handling
│   │   └── cacheMiddleware.js      ← Response caching
│   ├── models/
│   │   ├── User.js                 ← User schema + password hashing
│   │   ├── Interview.js            ← Interview session schema
│   │   ├── Question.js             ← Question bank schema
│   │   ├── Score.js                ← Comprehensive score schema
│   │   ├── Result.js               ← Result linking schema
│   │   ├── Recording.js            ← Audio recording reference
│   │   └── Goal.js                 ← User goal schema
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── interviewRoutes.js
│   │   ├── resultRoutes.js
│   │   ├── questionRoutes.js
│   │   ├── adminRoutes.js
│   │   ├── goalRoutes.js
│   │   └── speechRoutes.js
│   ├── services/
│   │   ├── geminiService.js        ← Gemini API + fallback evaluation
│   │   ├── scoreAggregator.js      ← ML-powered scoring engine
│   │   ├── autoSeeder.js           ← Database auto-population
│   │   └── googleSpeechService.js  ← Google Speech integration
│   ├── utils/
│   │   └── generateToken.js        ← JWT token generator
│   ├── seeders/                    ← Database seed data
│   ├── seeds/                      ← Question seed files
│   └── uploads/                    ← Audio recording storage
│
└── ml_engine/                      ← Python ML microservice
    ├── server.py                   ← FastAPI inference server
    ├── train_model.py              ← Model training pipeline
    ├── generate_dataset.py         ← Synthetic data generator
    ├── evaluate_models.py          ← Model evaluation script
    ├── test_server.py              ← API endpoint tests
    ├── behavioral_data.csv         ← Training dataset (5000+ samples)
    ├── requirements.txt            ← Python dependencies
    └── models/                     ← Trained model files
        ├── voice_model.joblib
        ├── facial_model.joblib
        ├── posture_model.joblib
        ├── scaler.joblib
        └── feature_config.joblib
```

---

## 11. How to Run the Project

### Prerequisites
- Node.js 18+
- Python 3.9+
- MongoDB (local or Atlas)
- Gemini API key (from Google AI Studio)

### Step 1: Start MongoDB
Ensure MongoDB is running locally on port 27017 or configure the connection string in `backend/.env`.

### Step 2: Start the Backend
```bash
cd backend
npm install
node server.js
```
Server starts on port 5000 (default).

### Step 3: Start the ML Engine
```bash
cd ml_engine
pip install -r requirements.txt
python server.py
```
ML service starts on port 8000.

### Step 4: Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend starts on port 5173. Open `http://localhost:5173` in the browser.

---

## 12. Key Algorithms Summary

| Algorithm | Location | Purpose |
|-----------|----------|---------|
| bcrypt hashing (12 rounds) | User.js | Secure password storage |
| JWT token generation | generateToken.js | Stateless authentication |
| MediaPipe FaceLandmarker | useFaceAnalysis.js | 468-point face landmark detection |
| MediaPipe Pose | usePostureAnalysis.js | Body skeleton tracking |
| Temporal smoothing (majority vote) | useFaceDetection.js | Reduce face detection flicker |
| Whisper vs Web Speech selection | InterviewRoom.jsx | Choose best transcript quality |
| GradientBoosting regression | train_model.py | Behavioral score prediction |
| StandardScaler normalization | train_model.py / server.py | Feature scaling for ML models |
| Weighted score aggregation | scoreAggregator.js | Final recruiter-grade scoring |
| Multi-model API fallback chain | geminiService.js | Reliable LLM evaluation |
| Local heuristic NLP scoring | geminiService.js | Offline answer evaluation |
| Risk flag detection | scoreAggregator.js | Behavioral warning system |
| Confidence classification | scoreAggregator.js | Hire/no-hire signal |
