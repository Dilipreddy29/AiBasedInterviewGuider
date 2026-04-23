"""
Procedural Dataset Generator for Interview Behavioral Signals
Generates 5,000+ synthetic but realistic mock interview data points.

This script creates ground-truth labels using complex scoring algorithms that
model how human recruiters evaluate non-verbal communication signals.

Author: ML Pipeline Generator
Version: 1.0.0
"""

import numpy as np
import pandas as pd
from typing import Tuple, Dict
import random

# Set seed for reproducibility
np.random.seed(42)
random.seed(42)

# ============================================================================
# REALISTIC DISTRIBUTION PARAMETERS (Based on Human Behavioral Research)
# ============================================================================

# WPM: Normal conversation 120-150, interview stress shifts this
# Source: Research on conversational speech rates
WPM_MEAN = 135
WPM_STD = 30
WPM_MIN = 60   # Very slow, nervous speakers
WPM_MAX = 220  # Very fast, anxious speakers

# Pitch Variance (in Hz): Measures vocal dynamism
# Monotone ~10-20Hz, expressive ~40-80Hz
PITCH_VAR_MEAN = 45
PITCH_VAR_STD = 20
PITCH_VAR_MIN = 5    # Extremely monotone
PITCH_VAR_MAX = 120  # Very animated/nervous

# Silence Pause Duration (seconds): Average pause length between phrases
PAUSE_MEAN = 0.8
PAUSE_STD = 0.5
PAUSE_MIN = 0.1
PAUSE_MAX = 4.0  # Very long, awkward pauses

# Filler Word Count (per minute): "um", "uh", "like", "you know"
FILLER_MEAN = 4
FILLER_STD = 3
FILLER_MIN = 0
FILLER_MAX = 20  # Excessive fillers indicate nervousness

# Gaze Offset (pixels from center): Measures where eyes are looking
GAZE_OFFSET_MEAN = 30
GAZE_OFFSET_STD = 25
GAZE_OFFSET_MIN = 0    # Perfect center gaze
GAZE_OFFSET_MAX = 150  # Looking far away

# Eye Contact Percentage: How often looking at camera
EYE_CONTACT_MEAN = 65
EYE_CONTACT_STD = 20
EYE_CONTACT_MIN = 10  # Avoiding eye contact
EYE_CONTACT_MAX = 98  # Intense staring

# Dominant Emotion Confidence (0-1): Model confidence in detected emotion
EMOTION_CONF_MEAN = 0.70
EMOTION_CONF_STD = 0.18
EMOTION_CONF_MIN = 0.20
EMOTION_CONF_MAX = 0.99

# Head Tilt Angle (degrees): Deviation from upright
HEAD_TILT_MEAN = 5
HEAD_TILT_STD = 8
HEAD_TILT_MIN = 0
HEAD_TILT_MAX = 45  # Significant head tilt

# Shoulder Shift (pixels): Asymmetry or movement
SHOULDER_SHIFT_MEAN = 12
SHOULDER_SHIFT_STD = 10
SHOULDER_SHIFT_MIN = 0
SHOULDER_SHIFT_MAX = 60  # Very poor posture


def generate_truncated_normal(mean: float, std: float, min_val: float, max_val: float, size: int) -> np.ndarray:
    """Generate normally distributed values truncated to realistic bounds."""
    samples = np.random.normal(mean, std, size)
    return np.clip(samples, min_val, max_val)


def generate_skewed_distribution(mean: float, std: float, min_val: float, max_val: float, 
                                  size: int, skew_direction: str = "right") -> np.ndarray:
    """
    Generate skewed distributions that better model real-world behavioral data.
    Most people cluster around 'acceptable' with tails toward poor performance.
    """
    if skew_direction == "right":
        # Right skew: Most values lower, tail toward higher
        alpha = 2.5
        samples = np.random.gamma(alpha, std/alpha, size) + (mean - std)
    else:
        # Left skew: Most values higher, tail toward lower
        alpha = 2.5
        samples = max_val - np.random.gamma(alpha, std/alpha, size)
    
    return np.clip(samples, min_val, max_val)


def generate_bimodal_distribution(mean1: float, mean2: float, std: float, 
                                   min_val: float, max_val: float, size: int,
                                   ratio: float = 0.7) -> np.ndarray:
    """
    Generate bimodal distribution - common in interview scenarios where
    candidates are either prepared or unprepared.
    """
    n1 = int(size * ratio)
    n2 = size - n1
    
    samples1 = np.random.normal(mean1, std, n1)
    samples2 = np.random.normal(mean2, std * 1.5, n2)
    
    samples = np.concatenate([samples1, samples2])
    np.random.shuffle(samples)
    
    return np.clip(samples, min_val, max_val)


def generate_input_features(n_samples: int = 5000) -> pd.DataFrame:
    """
    Generate realistic input feature distributions for behavioral signals.
    Uses mixture of distributions to model the diversity of interview candidates.
    """
    
    # WPM: Bimodal - nervous fast speakers vs. thoughtful slow speakers
    wpm = generate_bimodal_distribution(
        mean1=140, mean2=105, std=25,
        min_val=WPM_MIN, max_val=WPM_MAX, size=n_samples, ratio=0.65
    )
    
    # Pitch Variance: Right-skewed - most people are somewhat monotone under stress
    pitch_variance = generate_skewed_distribution(
        mean=PITCH_VAR_MEAN, std=PITCH_VAR_STD,
        min_val=PITCH_VAR_MIN, max_val=PITCH_VAR_MAX, 
        size=n_samples, skew_direction="right"
    )
    
    # Pause Duration: Right-skewed - occasional long pauses are common
    pause_duration = generate_skewed_distribution(
        mean=PAUSE_MEAN, std=PAUSE_STD,
        min_val=PAUSE_MIN, max_val=PAUSE_MAX,
        size=n_samples, skew_direction="right"
    )
    
    # Filler Count: Heavy right skew - most people have few, some have many
    filler_count = np.random.exponential(FILLER_MEAN, n_samples)
    filler_count = np.clip(filler_count, FILLER_MIN, FILLER_MAX).astype(int)
    
    # Gaze Offset: Right-skewed - most maintain reasonable gaze
    gaze_offset = generate_skewed_distribution(
        mean=GAZE_OFFSET_MEAN, std=GAZE_OFFSET_STD,
        min_val=GAZE_OFFSET_MIN, max_val=GAZE_OFFSET_MAX,
        size=n_samples, skew_direction="right"
    )
    
    # Eye Contact: Left-skewed - most candidates try to maintain contact
    eye_contact_pct = generate_skewed_distribution(
        mean=EYE_CONTACT_MEAN, std=EYE_CONTACT_STD,
        min_val=EYE_CONTACT_MIN, max_val=EYE_CONTACT_MAX,
        size=n_samples, skew_direction="left"
    )
    
    # Emotion Confidence: Normal-ish with slight left skew
    emotion_confidence = generate_truncated_normal(
        EMOTION_CONF_MEAN, EMOTION_CONF_STD,
        EMOTION_CONF_MIN, EMOTION_CONF_MAX, n_samples
    )
    
    # Head Tilt: Right-skewed - most keep head relatively straight
    head_tilt = generate_skewed_distribution(
        mean=HEAD_TILT_MEAN, std=HEAD_TILT_STD,
        min_val=HEAD_TILT_MIN, max_val=HEAD_TILT_MAX,
        size=n_samples, skew_direction="right"
    )
    
    # Shoulder Shift: Right-skewed - most maintain reasonable posture
    shoulder_shift = generate_skewed_distribution(
        mean=SHOULDER_SHIFT_MEAN, std=SHOULDER_SHIFT_STD,
        min_val=SHOULDER_SHIFT_MIN, max_val=SHOULDER_SHIFT_MAX,
        size=n_samples, skew_direction="right"
    )
    
    # Create candidate archetypes to add realistic correlations
    # Confident candidates: high eye contact, steady voice, good posture
    # Nervous candidates: low eye contact, fast speech, fidgeting
    # Bored candidates: low energy, monotone, poor engagement
    
    archetype = np.random.choice(
        ['confident', 'nervous', 'average', 'bored', 'overeager'],
        size=n_samples,
        p=[0.15, 0.25, 0.40, 0.10, 0.10]
    )
    
    # Apply archetype adjustments for realistic correlations
    for i in range(n_samples):
        if archetype[i] == 'confident':
            eye_contact_pct[i] = min(98, eye_contact_pct[i] * 1.2)
            pitch_variance[i] = min(100, pitch_variance[i] * 1.15)
            filler_count[i] = max(0, filler_count[i] * 0.5)
            shoulder_shift[i] = max(0, shoulder_shift[i] * 0.6)
            head_tilt[i] = max(0, head_tilt[i] * 0.7)
            
        elif archetype[i] == 'nervous':
            wpm[i] = min(220, wpm[i] * 1.25)
            filler_count[i] = min(20, filler_count[i] * 2.0)
            gaze_offset[i] = min(150, gaze_offset[i] * 1.5)
            eye_contact_pct[i] = max(10, eye_contact_pct[i] * 0.7)
            shoulder_shift[i] = min(60, shoulder_shift[i] * 1.8)
            
        elif archetype[i] == 'bored':
            pitch_variance[i] = max(5, pitch_variance[i] * 0.5)
            wpm[i] = max(60, wpm[i] * 0.8)
            eye_contact_pct[i] = max(10, eye_contact_pct[i] * 0.6)
            emotion_confidence[i] = max(0.2, emotion_confidence[i] * 0.8)
            
        elif archetype[i] == 'overeager':
            wpm[i] = min(220, wpm[i] * 1.3)
            pitch_variance[i] = min(120, pitch_variance[i] * 1.4)
            head_tilt[i] = min(45, head_tilt[i] * 1.5)
    
    return pd.DataFrame({
        'wpm': np.round(wpm, 1),
        'pitch_variance': np.round(pitch_variance, 2),
        'pause_duration': np.round(pause_duration, 3),
        'filler_count': filler_count.astype(int),
        'gaze_offset': np.round(gaze_offset, 1),
        'eye_contact_pct': np.round(eye_contact_pct, 1),
        'emotion_confidence': np.round(emotion_confidence, 3),
        'head_tilt': np.round(head_tilt, 2),
        'shoulder_shift': np.round(shoulder_shift, 1),
        'archetype': archetype  # Keep for analysis, won't be used as feature
    })


# ============================================================================
# GROUND TRUTH SCORE GENERATION ALGORITHMS
# ============================================================================

def calculate_voice_score(wpm: float, pitch_variance: float, pause_duration: float, 
                          filler_count: int) -> float:
    """
    Complex algorithm to generate realistic voice clarity scores.
    
    Scoring Philosophy:
    - Optimal WPM is 120-160 (bell curve penalty outside this range)
    - Pitch variance of 30-60Hz indicates engagement without anxiety
    - Pause duration of 0.5-1.2s is natural thinking time
    - Filler words heavily penalize clarity
    """
    
    # WPM Component (30% weight): Bell curve centered at 140
    wpm_optimal = 140
    wpm_tolerance = 35
    wpm_deviation = abs(wpm - wpm_optimal)
    wpm_score = max(0, 100 - (wpm_deviation / wpm_tolerance) ** 1.8 * 40)
    
    # Extra penalty for extreme speeds
    if wpm < 80 or wpm > 190:
        wpm_score *= 0.7
    
    # Pitch Variance Component (25% weight): Optimal range 35-65Hz
    pitch_optimal_low, pitch_optimal_high = 35, 65
    if pitch_optimal_low <= pitch_variance <= pitch_optimal_high:
        pitch_score = 95 + np.random.uniform(-5, 5)
    elif pitch_variance < pitch_optimal_low:
        # Monotone penalty
        pitch_score = 50 + (pitch_variance / pitch_optimal_low) * 45
    else:
        # Over-animated penalty (but less severe)
        excess = pitch_variance - pitch_optimal_high
        pitch_score = max(40, 95 - excess * 0.8)
    
    # Pause Duration Component (20% weight): Optimal 0.5-1.2s
    pause_optimal_low, pause_optimal_high = 0.5, 1.2
    if pause_optimal_low <= pause_duration <= pause_optimal_high:
        pause_score = 90 + np.random.uniform(-5, 10)
    elif pause_duration < pause_optimal_low:
        # Too rushed
        pause_score = 60 + (pause_duration / pause_optimal_low) * 30
    else:
        # Awkward long pauses
        excess = pause_duration - pause_optimal_high
        pause_score = max(20, 90 - excess * 25)
    
    # Filler Count Component (25% weight): Exponential penalty
    if filler_count == 0:
        filler_score = 100
    elif filler_count <= 2:
        filler_score = 90 - filler_count * 3
    elif filler_count <= 5:
        filler_score = 80 - (filler_count - 2) * 8
    elif filler_count <= 10:
        filler_score = 56 - (filler_count - 5) * 6
    else:
        filler_score = max(15, 26 - (filler_count - 10) * 2)
    
    # Weighted combination
    voice_score = (
        wpm_score * 0.30 +
        pitch_score * 0.25 +
        pause_score * 0.20 +
        filler_score * 0.25
    )
    
    return np.clip(voice_score, 0, 100)


def calculate_facial_score(gaze_offset: float, eye_contact_pct: float, 
                           emotion_confidence: float) -> float:
    """
    Complex algorithm to generate realistic facial expression scores.
    
    Scoring Philosophy:
    - Eye contact is crucial for interview success
    - Gaze offset penalizes looking away from camera
    - Emotion confidence indicates clear, readable expressions
    - Cross-feature interactions capture nuanced behaviors
    """
    
    # Eye Contact Component (45% weight): Primary driver
    if eye_contact_pct >= 80:
        eye_score = 90 + (eye_contact_pct - 80) * 0.5
    elif eye_contact_pct >= 60:
        eye_score = 70 + (eye_contact_pct - 60) * 1.0
    elif eye_contact_pct >= 40:
        eye_score = 45 + (eye_contact_pct - 40) * 1.25
    else:
        eye_score = 15 + eye_contact_pct * 0.75
    
    # Gaze Offset Component (30% weight): Inverse scoring
    if gaze_offset <= 20:
        gaze_score = 95 - gaze_offset * 0.25
    elif gaze_offset <= 50:
        gaze_score = 90 - (gaze_offset - 20) * 1.0
    elif gaze_offset <= 100:
        gaze_score = 60 - (gaze_offset - 50) * 0.8
    else:
        gaze_score = max(10, 20 - (gaze_offset - 100) * 0.2)
    
    # Emotion Confidence Component (25% weight)
    # High confidence = clear expressions, low = ambiguous/masked
    if emotion_confidence >= 0.85:
        emotion_score = 90 + (emotion_confidence - 0.85) * 66.67
    elif emotion_confidence >= 0.65:
        emotion_score = 70 + (emotion_confidence - 0.65) * 100
    elif emotion_confidence >= 0.45:
        emotion_score = 45 + (emotion_confidence - 0.45) * 125
    else:
        emotion_score = emotion_confidence * 100
    
    # Interaction penalty: Low eye contact + high gaze offset = compounded issue
    if eye_contact_pct < 50 and gaze_offset > 60:
        interaction_penalty = 8
    elif eye_contact_pct < 40 and gaze_offset > 40:
        interaction_penalty = 5
    else:
        interaction_penalty = 0
    
    # Bonus for excellent engagement
    if eye_contact_pct > 75 and gaze_offset < 25 and emotion_confidence > 0.75:
        engagement_bonus = 5
    else:
        engagement_bonus = 0
    
    facial_score = (
        eye_score * 0.45 +
        gaze_score * 0.30 +
        emotion_score * 0.25 -
        interaction_penalty +
        engagement_bonus
    )
    
    return np.clip(facial_score, 0, 100)


def calculate_posture_score(head_tilt: float, shoulder_shift: float, 
                            gaze_offset: float) -> float:
    """
    Complex algorithm to generate realistic posture scores.
    
    Scoring Philosophy:
    - Head tilt > 15 degrees indicates disengagement or nervousness
    - Shoulder shift indicates fidgeting or poor posture
    - Gaze offset correlates with body positioning
    - Small movements are natural, excessive is problematic
    """
    
    # Head Tilt Component (40% weight)
    if head_tilt <= 5:
        head_score = 95 + np.random.uniform(-3, 5)
    elif head_tilt <= 10:
        head_score = 85 - (head_tilt - 5) * 2
    elif head_tilt <= 20:
        head_score = 75 - (head_tilt - 10) * 3
    elif head_tilt <= 35:
        head_score = 45 - (head_tilt - 20) * 2
    else:
        head_score = max(10, 15 - (head_tilt - 35))
    
    # Shoulder Shift Component (35% weight)
    if shoulder_shift <= 8:
        shoulder_score = 95 - shoulder_shift * 0.5
    elif shoulder_shift <= 20:
        shoulder_score = 91 - (shoulder_shift - 8) * 2.5
    elif shoulder_shift <= 40:
        shoulder_score = 61 - (shoulder_shift - 20) * 1.8
    else:
        shoulder_score = max(10, 25 - (shoulder_shift - 40) * 0.75)
    
    # Alignment Component (25% weight): Uses gaze as proxy for body alignment
    if gaze_offset <= 25:
        alignment_score = 90 + np.random.uniform(-5, 10)
    elif gaze_offset <= 60:
        alignment_score = 90 - (gaze_offset - 25) * 1.0
    else:
        alignment_score = max(20, 55 - (gaze_offset - 60) * 0.5)
    
    # Stillness bonus: Very low movement indicates composure
    if head_tilt < 8 and shoulder_shift < 12:
        stillness_bonus = 4
    elif head_tilt < 12 and shoulder_shift < 18:
        stillness_bonus = 2
    else:
        stillness_bonus = 0
    
    # Fidgeting penalty: High movement in multiple dimensions
    if head_tilt > 20 and shoulder_shift > 30:
        fidget_penalty = 10
    elif head_tilt > 15 and shoulder_shift > 25:
        fidget_penalty = 5
    else:
        fidget_penalty = 0
    
    posture_score = (
        head_score * 0.40 +
        shoulder_score * 0.35 +
        alignment_score * 0.25 +
        stillness_bonus -
        fidget_penalty
    )
    
    return np.clip(posture_score, 0, 100)


def add_human_grading_noise(scores: np.ndarray, noise_std: float = 3.5) -> np.ndarray:
    """
    Add realistic noise to simulate human grading variations.
    Different graders might score the same performance slightly differently.
    """
    noise = np.random.normal(0, noise_std, len(scores))
    
    # Noise is smaller at extremes (high/low scores have more agreement)
    for i in range(len(scores)):
        if scores[i] > 90 or scores[i] < 20:
            noise[i] *= 0.5
        elif scores[i] > 80 or scores[i] < 30:
            noise[i] *= 0.7
    
    return np.clip(scores + noise, 0, 100)


def generate_target_labels(features_df: pd.DataFrame) -> pd.DataFrame:
    """Generate ground-truth scores based on input features."""
    
    n_samples = len(features_df)
    
    voice_scores = np.array([
        calculate_voice_score(
            features_df.iloc[i]['wpm'],
            features_df.iloc[i]['pitch_variance'],
            features_df.iloc[i]['pause_duration'],
            features_df.iloc[i]['filler_count']
        )
        for i in range(n_samples)
    ])
    
    facial_scores = np.array([
        calculate_facial_score(
            features_df.iloc[i]['gaze_offset'],
            features_df.iloc[i]['eye_contact_pct'],
            features_df.iloc[i]['emotion_confidence']
        )
        for i in range(n_samples)
    ])
    
    posture_scores = np.array([
        calculate_posture_score(
            features_df.iloc[i]['head_tilt'],
            features_df.iloc[i]['shoulder_shift'],
            features_df.iloc[i]['gaze_offset']
        )
        for i in range(n_samples)
    ])
    
    # Add human grading noise
    voice_scores = add_human_grading_noise(voice_scores, noise_std=3.0)
    facial_scores = add_human_grading_noise(facial_scores, noise_std=3.5)
    posture_scores = add_human_grading_noise(posture_scores, noise_std=3.2)
    
    return pd.DataFrame({
        'voice_score': np.round(voice_scores, 2),
        'facial_score': np.round(facial_scores, 2),
        'posture_score': np.round(posture_scores, 2)
    })


def generate_dataset(n_samples: int = 5000, output_path: str = "behavioral_data.csv") -> pd.DataFrame:
    """
    Main function to generate the complete dataset.
    """
    print(f"Generating {n_samples} synthetic interview behavioral data points...")
    print("=" * 60)
    
    # Generate input features
    print("Step 1/3: Generating input features with realistic distributions...")
    features_df = generate_input_features(n_samples)
    
    # Generate target labels
    print("Step 2/3: Computing ground-truth scores using complex algorithms...")
    labels_df = generate_target_labels(features_df)
    
    # Combine into final dataset (exclude archetype from ML features)
    print("Step 3/3: Assembling final dataset...")
    final_df = pd.concat([
        features_df.drop(columns=['archetype']),
        labels_df
    ], axis=1)
    
    # Save to CSV
    final_df.to_csv(output_path, index=False)
    print(f"\nDataset saved to: {output_path}")
    
    # Print statistics
    print("\n" + "=" * 60)
    print("DATASET STATISTICS")
    print("=" * 60)
    
    print("\n--- Input Features ---")
    print(final_df[['wpm', 'pitch_variance', 'pause_duration', 'filler_count', 
                    'gaze_offset', 'eye_contact_pct', 'emotion_confidence',
                    'head_tilt', 'shoulder_shift']].describe().round(2))
    
    print("\n--- Target Scores ---")
    print(final_df[['voice_score', 'facial_score', 'posture_score']].describe().round(2))
    
    print("\n--- Score Correlations ---")
    print(final_df[['voice_score', 'facial_score', 'posture_score']].corr().round(3))
    
    print("\n--- Archetype Distribution (for validation) ---")
    archetype_dist = features_df['archetype'].value_counts()
    for arch, count in archetype_dist.items():
        print(f"  {arch}: {count} ({count/n_samples*100:.1f}%)")
    
    return final_df


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Generate synthetic interview behavioral dataset")
    parser.add_argument("--samples", type=int, default=5000, help="Number of samples to generate")
    parser.add_argument("--output", type=str, default="behavioral_data.csv", help="Output CSV path")
    
    args = parser.parse_args()
    
    df = generate_dataset(n_samples=args.samples, output_path=args.output)
    
    print("\n" + "=" * 60)
    print("Dataset generation complete!")
    print(f"Total samples: {len(df)}")
    print(f"Features: {list(df.columns[:9])}")
    print(f"Targets: {list(df.columns[9:])}")
    print("=" * 60)
