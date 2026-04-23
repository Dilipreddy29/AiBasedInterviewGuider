"""
Test script for the ML inference server.
Tests the /analyze-behavior endpoint with sample data.
"""

import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from server import app, load_models, BehaviorInput
from fastapi.testclient import TestClient

# Load models first
print("Loading models...")
load_models()

# Create test client
client = TestClient(app)

def test_health():
    """Test health endpoint."""
    response = client.get("/health")
    print(f"\nHealth Check: {response.json()}")
    assert response.status_code == 200

def test_analyze_confident_candidate():
    """Test with a confident candidate profile."""
    print("\n" + "="*50)
    print("TEST: Confident Candidate")
    print("="*50)
    
    payload = {
        "wpm": 140,
        "pitch_variance": 50,
        "pause_duration": 0.8,
        "filler_count": 1,
        "gaze_offset": 15,
        "eye_contact_pct": 85,
        "emotion_confidence": 0.88,
        "head_tilt": 3,
        "shoulder_shift": 8
    }
    
    response = client.post("/analyze-behavior", json=payload)
    data = response.json()
    
    print(f"Voice Score: {data['voice_score']}")
    print(f"Facial Score: {data['facial_score']}")
    print(f"Posture Score: {data['posture_score']}")
    print(f"Confidence Level: {data['confidence_level']}")
    print(f"\nVoice Feedback: {data['voice_feedback']['feedback']}")
    print(f"Facial Feedback: {data['facial_feedback']['feedback']}")
    print(f"Posture Feedback: {data['posture_feedback']['feedback']}")
    print(f"\nOverall: {data['overall_feedback']}")
    
    assert response.status_code == 200
    assert data['voice_score'] > 75
    assert data['facial_score'] > 75
    assert data['posture_score'] > 75

def test_analyze_nervous_candidate():
    """Test with a nervous candidate profile."""
    print("\n" + "="*50)
    print("TEST: Nervous Candidate")
    print("="*50)
    
    payload = {
        "wpm": 190,
        "pitch_variance": 25,
        "pause_duration": 2.5,
        "filler_count": 12,
        "gaze_offset": 75,
        "eye_contact_pct": 40,
        "emotion_confidence": 0.45,
        "head_tilt": 25,
        "shoulder_shift": 45
    }
    
    response = client.post("/analyze-behavior", json=payload)
    data = response.json()
    
    print(f"Voice Score: {data['voice_score']}")
    print(f"Facial Score: {data['facial_score']}")
    print(f"Posture Score: {data['posture_score']}")
    print(f"Confidence Level: {data['confidence_level']}")
    print(f"\nVoice Issues: {data['voice_feedback']['issues']}")
    print(f"Facial Issues: {data['facial_feedback']['issues']}")
    print(f"Posture Issues: {data['posture_feedback']['issues']}")
    print(f"\nOverall: {data['overall_feedback']}")
    
    assert response.status_code == 200
    # Nervous candidate should score lower
    assert data['voice_score'] < 70
    assert data['facial_score'] < 70

def test_analyze_average_candidate():
    """Test with an average candidate profile."""
    print("\n" + "="*50)
    print("TEST: Average Candidate")
    print("="*50)
    
    payload = {
        "wpm": 125,
        "pitch_variance": 40,
        "pause_duration": 1.0,
        "filler_count": 5,
        "gaze_offset": 35,
        "eye_contact_pct": 65,
        "emotion_confidence": 0.68,
        "head_tilt": 10,
        "shoulder_shift": 20
    }
    
    response = client.post("/analyze-behavior", json=payload)
    data = response.json()
    
    print(f"Voice Score: {data['voice_score']}")
    print(f"Facial Score: {data['facial_score']}")
    print(f"Posture Score: {data['posture_score']}")
    print(f"Confidence Level: {data['confidence_level']}")
    print(f"\nStrengths Found:")
    print(f"  Voice: {data['voice_feedback']['strengths']}")
    print(f"  Facial: {data['facial_feedback']['strengths']}")
    print(f"  Posture: {data['posture_feedback']['strengths']}")
    
    assert response.status_code == 200

if __name__ == "__main__":
    print("="*60)
    print("ML INFERENCE SERVER - TEST SUITE")
    print("="*60)
    
    test_health()
    test_analyze_confident_candidate()
    test_analyze_nervous_candidate()
    test_analyze_average_candidate()
    
    print("\n" + "="*60)
    print("ALL TESTS PASSED!")
    print("="*60)
