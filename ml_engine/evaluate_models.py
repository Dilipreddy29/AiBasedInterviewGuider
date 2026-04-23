#!/usr/bin/env python3
"""
ML Models Evaluation & Accuracy Report
Evaluates all three trained models (Voice, Facial, Posture)
with comprehensive accuracy metrics
"""

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    mean_absolute_error, 
    mean_squared_error, 
    r2_score,
    explained_variance_score,
    mean_absolute_percentage_error
)
import joblib
import warnings
warnings.filterwarnings('ignore')

print("\n" + "="*80)
print("🤖 ML MODELS EVALUATION & ACCURACY REPORT")
print("="*80)

# Configuration
RANDOM_STATE = 42
TEST_SIZE = 0.20

VOICE_FEATURES = ['wpm', 'pitch_variance', 'pause_duration', 'filler_count']
FACIAL_FEATURES = ['gaze_offset', 'eye_contact_pct', 'emotion_confidence']
POSTURE_FEATURES = ['head_tilt', 'shoulder_shift', 'gaze_offset']

ALL_FEATURES = [
    'wpm', 'pitch_variance', 'pause_duration', 'filler_count',
    'gaze_offset', 'eye_contact_pct', 'emotion_confidence',
    'head_tilt', 'shoulder_shift'
]

# Load models
print("\n[1] Loading trained models...")
try:
    voice_model = joblib.load('models/voice_model.joblib')
    facial_model = joblib.load('models/facial_model.joblib')
    posture_model = joblib.load('models/posture_model.joblib')
    scaler = joblib.load('models/scaler.joblib')
    print("✅ All models loaded successfully")
except Exception as e:
    print(f"❌ Error loading models: {e}")
    exit(1)

# Load dataset
print("\n[2] Loading and preparing dataset...")
try:
    df = pd.read_csv('behavioral_data.csv')
    print(f"✅ Loaded {len(df)} behavioral samples")
except Exception as e:
    print(f"❌ Error loading dataset: {e}")
    exit(1)

# Prepare test data
print("\n[3] Preparing test data (20% split)...")
X_all = df[ALL_FEATURES].values
X_scaled = scaler.transform(X_all)

datasets = {}
for target, features in [
    ('voice', VOICE_FEATURES),
    ('facial', FACIAL_FEATURES),
    ('posture', POSTURE_FEATURES)
]:
    y = df[f'{target}_score'].values
    feature_indices = [ALL_FEATURES.index(f) for f in features]
    X_target = X_scaled[:, feature_indices]
    
    X_train, X_test, y_train, y_test = train_test_split(
        X_target, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
    )
    
    datasets[target] = {
        'X_test': X_test,
        'y_test': y_test,
        'X_train': X_train,
        'y_train': y_train,
        'features': features
    }
    print(f"  • {target.upper():8} | Test: {len(X_test):4} | Train: {len(X_train):4}")

# Evaluate each model
print("\n" + "="*80)
print("📊 ACCURACY METRICS FOR EACH MODEL")
print("="*80)

models = {
    'voice': voice_model,
    'facial': facial_model,
    'posture': posture_model
}

results = {}

for model_name, model in models.items():
    print(f"\n{'-'*80}")
    print(f"🎯 {model_name.upper()} SCORE MODEL")
    print(f"{'-'*80}")
    
    dataset = datasets[model_name]
    X_test = dataset['X_test']
    y_test = dataset['y_test']
    X_train = dataset['X_train']
    y_train = dataset['y_train']
    features = dataset['features']
    
    # Predictions
    y_pred_train = np.clip(model.predict(X_train), 0, 100)
    y_pred_test = np.clip(model.predict(X_test), 0, 100)
    
    # Test metrics
    test_mae = mean_absolute_error(y_test, y_pred_test)
    test_rmse = np.sqrt(mean_squared_error(y_test, y_pred_test))
    test_r2 = r2_score(y_test, y_pred_test)
    test_evs = explained_variance_score(y_test, y_pred_test)
    test_mape = mean_absolute_percentage_error(y_test, y_pred_test)
    
    # Train metrics (for overfitting check)
    train_mae = mean_absolute_error(y_train, y_pred_train)
    train_r2 = r2_score(y_train, y_pred_train)
    
    # Cross-validation
    cv_mae = -cross_val_score(model, X_train, y_train, cv=5, scoring='neg_mean_absolute_error').mean()
    cv_r2 = cross_val_score(model, X_train, y_train, cv=5, scoring='r2').mean()
    
    # Store results
    results[model_name] = {
        'test_mae': test_mae,
        'test_rmse': test_rmse,
        'test_r2': test_r2,
        'test_evs': test_evs,
        'test_mape': test_mape,
        'train_mae': train_mae,
        'train_r2': train_r2,
        'cv_mae': cv_mae,
        'cv_r2': cv_r2,
        'n_train': len(X_train),
        'n_test': len(X_test)
    }
    
    # Print metrics
    print(f"\n✅ Test Set Performance (on {len(X_test)} samples):")
    print(f"   Mean Absolute Error (MAE):          {test_mae:6.3f} pts")
    print(f"   Root Mean Squared Error (RMSE):     {test_rmse:6.3f} pts")
    print(f"   R² Score (variance explained):      {test_r2:6.4f}")
    print(f"   Explained Variance Score:           {test_evs:6.4f}")
    print(f"   Mean Absolute % Error (MAPE):       {test_mape:6.2f}%")
    
    print(f"\n📈 Training vs Test (Overfitting Check):")
    print(f"   Train MAE:  {train_mae:6.3f} pts")
    print(f"   Test MAE:   {test_mae:6.3f} pts")
    print(f"   Difference: {abs(test_mae - train_mae):6.3f} pts {'✅ GOOD' if abs(test_mae - train_mae) < 1.0 else '⚠️  WARNING'}")
    print(f"   Train R²:   {train_r2:6.4f}")
    print(f"   Test R²:    {test_r2:6.4f}")
    
    print(f"\n🔄 Cross-Validation (5-fold):")
    print(f"   CV MAE:     {cv_mae:6.3f} pts")
    print(f"   CV R²:      {cv_r2:6.4f}")
    
    # Error distribution
    residuals = y_test - y_pred_test
    print(f"\n📊 Error Distribution:")
    print(f"   Mean Error:        {residuals.mean():6.3f} (should be ~0)")
    print(f"   Std Dev:           {residuals.std():6.3f}")
    print(f"   Within ±5 points:  {(np.abs(residuals) <= 5).mean()*100:6.1f}%")
    print(f"   Within ±10 points: {(np.abs(residuals) <= 10).mean()*100:6.1f}%")
    print(f"   Within ±15 points: {(np.abs(residuals) <= 15).mean()*100:6.1f}%")
    print(f"   Max Error:         {np.abs(residuals).max():6.1f} pts")
    
    # Feature importance
    if hasattr(model, 'feature_importances_'):
        print(f"\n🎯 Feature Importance:")
        importances = model.feature_importances_
        for feat, imp in sorted(zip(features, importances), key=lambda x: -x[1]):
            bar = '█' * int(imp * 30)
            print(f"   {feat:20} {imp:6.4f}  {bar}")
    
    # Accuracy rating
    if test_r2 > 0.85:
        rating = "⭐⭐⭐⭐⭐ EXCELLENT"
    elif test_r2 > 0.75:
        rating = "⭐⭐⭐⭐ VERY GOOD"
    elif test_r2 > 0.65:
        rating = "⭐⭐⭐ GOOD"
    elif test_r2 > 0.50:
        rating = "⭐⭐ FAIR"
    else:
        rating = "⭐ NEEDS IMPROVEMENT"
    
    print(f"\n🏆 Overall Rating: {rating}")
    print(f"   (based on R² = {test_r2:.4f})")

# Summary table
print("\n" + "="*80)
print("📋 SUMMARY TABLE - ALL MODELS")
print("="*80)

summary_data = []
for model_name in ['voice', 'facial', 'posture']:
    r = results[model_name]
    summary_data.append({
        'Model': model_name.upper(),
        'R² Score': f"{r['test_r2']:.4f}",
        'MAE': f"{r['test_mae']:.2f}",
        'RMSE': f"{r['test_rmse']:.2f}",
        'MAPE': f"{r['test_mape']:.1f}%",
        'CV R²': f"{r['cv_r2']:.4f}",
        'Samples': f"{r['n_test']}"
    })

summary_df = pd.DataFrame(summary_data)
print(summary_df.to_string(index=False))

# Overall statistics
print("\n" + "="*80)
print("🎯 OVERALL STATISTICS")
print("="*80)

avg_r2 = np.mean([results[m]['test_r2'] for m in models.keys()])
avg_mae = np.mean([results[m]['test_mae'] for m in models.keys()])
avg_rmse = np.mean([results[m]['test_rmse'] for m in models.keys()])

print(f"\n Average R² Score:    {avg_r2:.4f}")
print(f"   • All models explain {avg_r2*100:.1f}% of variance in scores")
print(f"   • Prediction accuracy is {'EXCELLENT' if avg_r2 > 0.85 else 'VERY GOOD' if avg_r2 > 0.75 else 'GOOD'}")

print(f"\n Average Mean Absolute Error: {avg_mae:.2f} points")
print(f"   • Predictions off by ~{avg_mae:.1f} points on average (out of 100)")
print(f"   • This is a {'✅ VERY ACCURATE' if avg_mae < 3 else '✅ ACCURATE' if avg_mae < 5 else '✅ ACCEPTABLE'} prediction")

print(f"\n Average RMSE:        {avg_rmse:.2f} points")
print(f"   • Root mean squared error indicates typical error magnitude")

print(f"\n Total Samples Evaluated: {sum(results[
