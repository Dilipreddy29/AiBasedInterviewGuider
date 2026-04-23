"""
FastAPI Inference Microservice for Interview Behavioral Scoring
Loads trained ML models and provides real-time score predictions with dynamic feedback.

Endpoint: POST /analyze-behavior
Returns: predicted scores (0-100) with contextual feedback strings

Author: ML Pipeline Generator
Version: 2.0.0 (with comprehensive logging)
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from typing import Dict, List, Optional, Any
import numpy as np
import joblib
import os
import logging
from datetime import datetime
from contextlib import asynccontextmanager

# ============================================================================
# LOGGING CONFIGURATION
# ============================================================================

# Configure logging with colors and formatting
class ColoredFormatter(logging.Formatter):
    """Custom formatter with colors for console output."""
    
    COLORS = {
        'DEBUG': '\033[36m',     # Cyan
        'INFO': '\033[32m',      # Green
        'WARNING': '\033[33m',   # Yellow
        'ERROR': '\033[31m',     # Red
        'CRITICAL': '\033[35m',  # Magenta
        'RESET': '\033[0m'       # Reset
    }
    
    def format(self, record):
        color = self.COLORS.get(record.levelname, self.COLORS['RESET'])
        reset = self.COLORS['RESET']
        record.levelname = f"{color}{record.levelname}{reset}"
        return super().format(record)

# Create logger
logger = logging.getLogger("ML-Server")
logger.setLevel(logging.DEBUG)

# Console handler with colors
console_handler = logging.StreamHandler()
console_handler.setLevel(logging.DEBUG)
formatter = ColoredFormatter(
    '%(asctime)s | %(levelname)s | %(message)s',
    datefmt='%H:%M:%S'
)
console_handler.setFormatter(formatter)
logger.addHandler(console_handler)

# ============================================================================
# CONFIGURATION
# ============================================================================

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
HOST = "0.0.0.0"
PORT = 8000

# Feature configuration
ALL_FEATURES = [
    'wpm', 'pitch_variance', 'pause_duration', 'filler_count',
    'gaze_offset', 'eye_contact_pct', 'emotion_confidence',
    'head_tilt', 'shoulder_shift'
]

VOICE_FEATURES = ['wpm', 'pitch_variance', 'pause_duration', 'filler_count']
FACIAL_FEATURES = ['gaze_offset', 'eye_contact_pct', 'emotion_confidence']
POSTURE_FEATURES = ['head_tilt', 'shoulder_shift', 'gaze_offset']

# Optimal ranges for feedback generation
OPTIMAL_RANGES = {
    'wpm': (80, 160, "speech pace"),
    'pitch_variance': (35, 65, "vocal variety"),
    'pause_duration': (0.5, 1.2, "pause timing"),
    'filler_count': (0, 3, "filler words"),
    'gaze_offset': (0, 25, "gaze direction"),
    'eye_contact_pct': (70, 95, "eye contact"),
    'emotion_confidence': (0.7, 1.0, "expression clarity"),
    'head_tilt': (0, 10, "head position"),
    'shoulder_shift': (0, 15, "posture stability")
}

# Request counter for tracking
request_counter = 0

# ============================================================================
# REQUEST/RESPONSE MODELS
# ============================================================================

class BehaviorInput(BaseModel):
    """Input schema for behavioral analysis."""
    wpm: float = Field(..., ge=0, le=300, description="Words per minute")
    pitch_variance: float = Field(..., ge=0, le=200, description="Pitch variance in Hz")
    pause_duration: float = Field(..., ge=0, le=10, description="Average pause duration in seconds")
    filler_count: int = Field(..., ge=0, le=50, description="Filler words per minute")
    gaze_offset: float = Field(..., ge=0, le=300, description="Gaze offset from center in pixels")
    eye_contact_pct: float = Field(..., ge=0, le=100, description="Eye contact percentage")
    emotion_confidence: float = Field(..., ge=0, le=1, description="Emotion detection confidence")
    head_tilt: float = Field(..., ge=0, le=90, description="Head tilt angle in degrees")
    shoulder_shift: float = Field(..., ge=0, le=100, description="Shoulder shift in pixels")

    @field_validator('*', mode='before')
    @classmethod
    def convert_to_float(cls, v: Any) -> float:
        if v is None:
            return 0
        return float(v) if not isinstance(v, (int, float)) else v


class ScoreFeedback(BaseModel):
    """Feedback for a single score category."""
    score: float
    feedback: str
    issues: List[str]
    strengths: List[str]


class BehaviorResponse(BaseModel):
    """Output schema for behavioral analysis."""
    voice_score: float
    facial_score: float
    posture_score: float
    voice_feedback: ScoreFeedback
    facial_feedback: ScoreFeedback
    posture_feedback: ScoreFeedback
    overall_feedback: str
    confidence_level: str


# ============================================================================
# MODEL LOADING
# ============================================================================

# Global model storage
models = {}
scaler = None


def load_models():
    """Load all trained models and scaler."""
    global models, scaler
    
    logger.info("=" * 50)
    logger.info("LOADING ML MODELS")
    logger.info("=" * 50)
    logger.info(f"Model directory: {MODEL_DIR}")
    
    try:
        logger.info("[1/4] Loading voice_model.joblib...")
        models['voice'] = joblib.load(os.path.join(MODEL_DIR, "voice_model.joblib"))
        logger.info("      Voice model loaded successfully")
        
        logger.info("[2/4] Loading facial_model.joblib...")
        models['facial'] = joblib.load(os.path.join(MODEL_DIR, "facial_model.joblib"))
        logger.info("      Facial model loaded successfully")
        
        logger.info("[3/4] Loading posture_model.joblib...")
        models['posture'] = joblib.load(os.path.join(MODEL_DIR, "posture_model.joblib"))
        logger.info("      Posture model loaded successfully")
        
        logger.info("[4/4] Loading scaler.joblib...")
        scaler = joblib.load(os.path.join(MODEL_DIR, "scaler.joblib"))
        logger.info("      Scaler loaded successfully")
        
        logger.info("=" * 50)
        logger.info("ALL MODELS LOADED SUCCESSFULLY!")
        logger.info("=" * 50)
        return True
    except Exception as e:
        logger.error(f"Error loading models: {e}")
        return False


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load models on startup."""
    load_models()
    yield
    logger.info("Shutting down ML service...")


# ============================================================================
# FASTAPI APPLICATION
# ============================================================================

app = FastAPI(
    title="Interview Behavioral Scoring API",
    description="ML-powered non-verbal behavioral analysis for interviews",
    version="2.0.0",
    lifespan=lifespan
)

# CORS middleware for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================================
# FEEDBACK GENERATION
# ============================================================================

def generate_voice_feedback(input_data: BehaviorInput, score: float) -> ScoreFeedback:
    """Generate detailed feedback for voice score."""
    issues = []
    strengths = []
    feedback_parts = []
    
    wpm = input_data.wpm
    if wpm < 70:
        issues.append(f"Speaking too slowly ({wpm:.0f} WPM). Target 80-160 WPM.")
        feedback_parts.append("slow speech pace")
    elif wpm > 170:
        issues.append(f"Speaking too fast ({wpm:.0f} WPM). Slow down for clarity.")
        feedback_parts.append("rushed delivery")
    elif 70 <= wpm <= 170:
        strengths.append(f"Good speech pace ({wpm:.0f} WPM)")
    
    pitch = input_data.pitch_variance
    if pitch < 25:
        issues.append(f"Monotone delivery (pitch variance: {pitch:.1f}Hz). Add vocal variety.")
        feedback_parts.append("monotone voice")
    elif pitch > 80:
        issues.append(f"Overly variable pitch ({pitch:.1f}Hz). Aim for controlled expression.")
        feedback_parts.append("erratic vocal tone")
    elif 35 <= pitch <= 65:
        strengths.append("Good vocal variety and engagement")
    
    pause = input_data.pause_duration
    if pause > 2.0:
        issues.append(f"Long pauses ({pause:.1f}s average). Reduce hesitation.")
        feedback_parts.append("excessive pauses")
    elif pause < 0.4:
        issues.append(f"Not enough pauses ({pause:.1f}s). Add breathing room.")
        feedback_parts.append("rushed without pauses")
    elif 0.5 <= pause <= 1.2:
        strengths.append("Natural pause timing")
    
    fillers = input_data.filler_count
    if fillers > 8:
        issues.append(f"Excessive filler words ({fillers}/min). Practice eliminating 'um', 'uh', 'like'.")
        feedback_parts.append("too many filler words")
    elif fillers > 5:
        issues.append(f"Moderate filler word usage ({fillers}/min). Try to reduce.")
        feedback_parts.append("filler words")
    elif fillers <= 2:
        strengths.append("Minimal filler word usage")
    
    if score >= 85:
        feedback = "Excellent vocal delivery with clear articulation and engaging tone."
    elif score >= 70:
        if feedback_parts:
            feedback = f"Good vocal delivery. Minor improvements needed: {', '.join(feedback_parts)}."
        else:
            feedback = "Good vocal delivery with room for minor improvements."
    elif score >= 55:
        feedback = f"Your voice score of {score:.0f} was affected by {', '.join(feedback_parts)}."
    else:
        feedback = f"Voice clarity needs significant improvement. Focus on: {', '.join(feedback_parts)}."
    
    return ScoreFeedback(score=round(score, 2), feedback=feedback, issues=issues, strengths=strengths)


def generate_facial_feedback(input_data: BehaviorInput, score: float) -> ScoreFeedback:
    """Generate detailed feedback for facial expression score."""
    issues = []
    strengths = []
    feedback_parts = []
    
    eye_contact = input_data.eye_contact_pct
    if eye_contact < 50:
        issues.append(f"Low eye contact ({eye_contact:.0f}%). Aim for 70-85% engagement.")
        feedback_parts.append("avoiding eye contact")
    elif eye_contact < 65:
        issues.append(f"Moderate eye contact ({eye_contact:.0f}%). Try to increase engagement.")
        feedback_parts.append("inconsistent eye contact")
    elif eye_contact >= 75:
        strengths.append(f"Strong eye contact maintained ({eye_contact:.0f}%)")
    
    gaze = input_data.gaze_offset
    if gaze > 60:
        issues.append(f"Looking away from camera too often (offset: {gaze:.0f}px).")
        feedback_parts.append("gaze wandering off-camera")
    elif gaze > 35:
        issues.append(f"Gaze slightly off-center. Focus on the camera lens.")
        feedback_parts.append("slight gaze drift")
    elif gaze <= 20:
        strengths.append("Excellent camera focus")
    
    emotion = input_data.emotion_confidence
    if emotion < 0.5:
        issues.append(f"Expression unclear or masked. Show more genuine emotion.")
        feedback_parts.append("unclear facial expressions")
    elif emotion < 0.65:
        issues.append(f"Somewhat neutral expression. Add warmth and engagement.")
        feedback_parts.append("neutral expression")
    elif emotion >= 0.8:
        strengths.append("Clear, confident facial expressions")
    
    if score >= 85:
        feedback = "Excellent non-verbal presence with strong eye contact and clear expressions."
    elif score >= 70:
        if feedback_parts:
            feedback = f"Good facial engagement. Areas to improve: {', '.join(feedback_parts)}."
        else:
            feedback = "Good facial presence with minor room for improvement."
    elif score >= 55:
        feedback = f"Your facial score of {score:.0f} was heavily affected by {', '.join(feedback_parts)}."
    else:
        feedback = f"Facial presence needs work. Focus on: {', '.join(feedback_parts)}."
    
    return ScoreFeedback(score=round(score, 2), feedback=feedback, issues=issues, strengths=strengths)


def generate_posture_feedback(input_data: BehaviorInput, score: float) -> ScoreFeedback:
    """Generate detailed feedback for posture score."""
    issues = []
    strengths = []
    feedback_parts = []
    
    head = input_data.head_tilt
    if head > 20:
        issues.append(f"Significant head tilt ({head:.0f} deg). Keep head upright for professional appearance.")
        feedback_parts.append("excessive head tilt")
    elif head > 12:
        issues.append(f"Noticeable head tilt ({head:.0f} deg). Try to keep your head centered.")
        feedback_parts.append("head tilting")
    elif head <= 8:
        strengths.append("Good head position and alignment")
    
    shoulders = input_data.shoulder_shift
    if shoulders > 35:
        issues.append(f"Excessive body movement ({shoulders:.0f}px). Stay more composed.")
        feedback_parts.append("fidgeting and body movement")
    elif shoulders > 20:
        issues.append(f"Noticeable shoulder movement. Try to maintain a stable posture.")
        feedback_parts.append("some restlessness")
    elif shoulders <= 12:
        strengths.append("Stable, composed posture")
    
    gaze = input_data.gaze_offset
    if head > 15 and shoulders > 25:
        issues.append("Multiple posture issues detected. Focus on overall body alignment.")
        feedback_parts.append("overall posture instability")
    elif head <= 10 and shoulders <= 15 and gaze <= 25:
        strengths.append("Excellent overall body language")
    
    if score >= 85:
        feedback = "Excellent posture demonstrating confidence and professionalism."
    elif score >= 70:
        if feedback_parts:
            feedback = f"Good posture overall. Minor adjustments: {', '.join(feedback_parts)}."
        else:
            feedback = "Good posture with room for refinement."
    elif score >= 55:
        feedback = f"Your posture score of {score:.0f} was affected by {', '.join(feedback_parts)}."
    else:
        feedback = f"Posture needs significant improvement. Address: {', '.join(feedback_parts)}."
    
    return ScoreFeedback(score=round(score, 2), feedback=feedback, issues=issues, strengths=strengths)


def generate_overall_feedback(voice: float, facial: float, posture: float) -> tuple:
    """Generate overall feedback and confidence level."""
    avg_score = (voice + facial + posture) / 3
    
    if avg_score >= 85:
        confidence = "High"
        feedback = "Outstanding non-verbal communication. You project confidence and professionalism."
    elif avg_score >= 75:
        confidence = "Medium-High"
        feedback = "Strong non-verbal presence. Minor refinements would make you even more compelling."
    elif avg_score >= 65:
        confidence = "Medium"
        feedback = "Adequate non-verbal communication with clear areas for improvement."
    elif avg_score >= 50:
        confidence = "Medium-Low"
        feedback = "Non-verbal signals need attention. Practice the areas highlighted above."
    else:
        confidence = "Low"
        feedback = "Significant improvement needed in non-verbal communication. Consider mock interview practice."
    
    return feedback, confidence


# ============================================================================
# API ENDPOINTS
# ============================================================================

@app.get("/")
async def root():
    """Health check endpoint."""
    logger.debug("Health check requested (GET /)")
    return {
        "service": "Interview Behavioral Scoring API",
        "status": "running",
        "models_loaded": len(models) == 3
    }


@app.get("/health")
async def health():
    """Detailed health check."""
    logger.debug("Detailed health check requested (GET /health)")
    return {
        "status": "healthy",
        "models": {
            "voice": "voice" in models,
            "facial": "facial" in models,
            "posture": "posture" in models,
            "scaler": scaler is not None
        }
    }


@app.post("/analyze-behavior", response_model=BehaviorResponse)
async def analyze_behavior(input_data: BehaviorInput):
    """
    Analyze behavioral signals and return ML-predicted scores with feedback.
    """
    global request_counter
    request_counter += 1
    request_id = request_counter
    start_time = datetime.now()
    
    logger.info("=" * 60)
    logger.info(f"[REQUEST #{request_id}] POST /analyze-behavior")
    logger.info("=" * 60)
    
    if not models or scaler is None:
        logger.error(f"[REQUEST #{request_id}] Models not loaded!")
        raise HTTPException(status_code=503, detail="Models not loaded")
    
    try:
        # ── Step 1: Log received input data ──
        logger.info(f"[REQUEST #{request_id}] STEP 1: Received behavioral data from Node.js")
        logger.info(f"  >> VOICE DATA:")
        logger.info(f"       WPM: {input_data.wpm}")
        logger.info(f"       Pitch Variance: {input_data.pitch_variance} Hz")
        logger.info(f"       Pause Duration: {input_data.pause_duration} sec")
        logger.info(f"       Filler Count: {input_data.filler_count}")
        logger.info(f"  >> FACIAL DATA:")
        logger.info(f"       Gaze Offset: {input_data.gaze_offset} px")
        logger.info(f"       Eye Contact: {input_data.eye_contact_pct}%")
        logger.info(f"       Emotion Confidence: {input_data.emotion_confidence}")
        logger.info(f"  >> POSTURE DATA:")
        logger.info(f"       Head Tilt: {input_data.head_tilt} deg")
        logger.info(f"       Shoulder Shift: {input_data.shoulder_shift} px")
        
        # ── Step 2: Prepare features ──
        logger.info(f"[REQUEST #{request_id}] STEP 2: Preparing feature array for ML models")
        features_all = np.array([[
            input_data.wpm,
            input_data.pitch_variance,
            input_data.pause_duration,
            input_data.filler_count,
            input_data.gaze_offset,
            input_data.eye_contact_pct,
            input_data.emotion_confidence,
            input_data.head_tilt,
            input_data.shoulder_shift
        ]])
        logger.debug(f"  >> Raw features: {features_all[0]}")
        
        # ── Step 3: Scale features ──
        logger.info(f"[REQUEST #{request_id}] STEP 3: Scaling features using StandardScaler")
        features_scaled = scaler.transform(features_all)
        logger.debug(f"  >> Scaled features: {features_scaled[0].round(3)}")
        
        # ── Step 4: Get feature indices ──
        voice_idx = [ALL_FEATURES.index(f) for f in VOICE_FEATURES]
        facial_idx = [ALL_FEATURES.index(f) for f in FACIAL_FEATURES]
        posture_idx = [ALL_FEATURES.index(f) for f in POSTURE_FEATURES]
        
        # ── Step 5: Predict Voice Score ──
        logger.info(f"[REQUEST #{request_id}] STEP 4: Running VOICE model prediction")
        voice_features = features_scaled[:, voice_idx]
        logger.debug(f"  >> Voice features (scaled): {voice_features[0].round(3)}")
        voice_score_raw = models['voice'].predict(voice_features)[0]
        voice_score = float(np.clip(voice_score_raw, 0, 100))
        logger.info(f"  >> VOICE SCORE: {voice_score:.2f}/100")
        
        # ── Step 6: Predict Facial Score ──
        logger.info(f"[REQUEST #{request_id}] STEP 5: Running FACIAL model prediction")
        facial_features = features_scaled[:, facial_idx]
        logger.debug(f"  >> Facial features (scaled): {facial_features[0].round(3)}")
        facial_score_raw = models['facial'].predict(facial_features)[0]
        facial_score = float(np.clip(facial_score_raw, 0, 100))
        logger.info(f"  >> FACIAL SCORE: {facial_score:.2f}/100")
        
        # ── Step 7: Predict Posture Score ──
        logger.info(f"[REQUEST #{request_id}] STEP 6: Running POSTURE model prediction")
        posture_features = features_scaled[:, posture_idx]
        logger.debug(f"  >> Posture features (scaled): {posture_features[0].round(3)}")
        posture_score_raw = models['posture'].predict(posture_features)[0]
        posture_score = float(np.clip(posture_score_raw, 0, 100))
        logger.info(f"  >> POSTURE SCORE: {posture_score:.2f}/100")
        
        # ── Step 8: Generate feedback ──
        logger.info(f"[REQUEST #{request_id}] STEP 7: Generating feedback for each category")
        voice_feedback = generate_voice_feedback(input_data, voice_score)
        logger.info(f"  >> Voice feedback generated: {len(voice_feedback.issues)} issues, {len(voice_feedback.strengths)} strengths")
        
        facial_feedback = generate_facial_feedback(input_data, facial_score)
        logger.info(f"  >> Facial feedback generated: {len(facial_feedback.issues)} issues, {len(facial_feedback.strengths)} strengths")
        
        posture_feedback = generate_posture_feedback(input_data, posture_score)
        logger.info(f"  >> Posture feedback generated: {len(posture_feedback.issues)} issues, {len(posture_feedback.strengths)} strengths")
        
        # ── Step 9: Generate overall assessment ──
        logger.info(f"[REQUEST #{request_id}] STEP 8: Generating overall assessment")
        overall_feedback, confidence_level = generate_overall_feedback(voice_score, facial_score, posture_score)
        avg_score = (voice_score + facial_score + posture_score) / 3
        logger.info(f"  >> Average Score: {avg_score:.2f}/100")
        logger.info(f"  >> Confidence Level: {confidence_level}")
        
        # ── Step 10: Build response ──
        elapsed = (datetime.now() - start_time).total_seconds() * 1000
        logger.info(f"[REQUEST #{request_id}] STEP 9: Building response")
        
        response = BehaviorResponse(
            voice_score=round(voice_score, 2),
            facial_score=round(facial_score, 2),
            posture_score=round(posture_score, 2),
            voice_feedback=voice_feedback,
            facial_feedback=facial_feedback,
            posture_feedback=posture_feedback,
            overall_feedback=overall_feedback,
            confidence_level=confidence_level
        )
        
        logger.info("=" * 60)
        logger.info(f"[REQUEST #{request_id}] COMPLETE - Sending response to Node.js")
        logger.info(f"  >> Voice: {voice_score:.1f} | Facial: {facial_score:.1f} | Posture: {posture_score:.1f}")
        logger.info(f"  >> Processing time: {elapsed:.1f}ms")
        logger.info("=" * 60)
        
        return response
        
    except Exception as e:
        logger.error(f"[REQUEST #{request_id}] ERROR: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")


# ============================================================================
# MAIN ENTRY POINT
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    
    print("\n" + "=" * 60)
    print("  INTERVIEW BEHAVIORAL SCORING - ML INFERENCE SERVER")
    print("  Version 2.0.0 (with comprehensive logging)")
    print("=" * 60)
    print(f"  Starting server at http://{HOST}:{PORT}")
    print(f"  API docs available at http://{HOST}:{PORT}/docs")
    print("=" * 60 + "\n")
    
    uvicorn.run(app, host=HOST, port=PORT, log_level="info")
