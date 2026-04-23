"""
Model Training Script for Interview Behavioral Scoring
Trains three separate ML regressors for Voice, Facial, and Posture scores.

ANTI-OVERFITTING MEASURES:
  - Regularization via max_depth, min_samples_leaf, min_samples_split
  - Early stopping with validation set
  - Cross-validation for robust evaluation
  - Train/Test split comparison to detect overfitting
  - Subsample < 1.0 for stochastic gradient boosting

Author: ML Pipeline Generator
Version: 2.0.0
"""

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score, learning_curve
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score, explained_variance_score
import joblib
import os
from typing import Dict, Tuple, Any
import warnings
warnings.filterwarnings('ignore')

# Configuration
RANDOM_STATE = 42
TEST_SIZE = 0.20      # 20% for testing
VAL_SIZE = 0.15       # 15% of training for validation (early stopping)
CV_FOLDS = 5

# Feature groups for each target
VOICE_FEATURES = ['wpm', 'pitch_variance', 'pause_duration', 'filler_count']
FACIAL_FEATURES = ['gaze_offset', 'eye_contact_pct', 'emotion_confidence']
POSTURE_FEATURES = ['head_tilt', 'shoulder_shift', 'gaze_offset']

# All features (for shared scaler)
ALL_FEATURES = [
    'wpm', 'pitch_variance', 'pause_duration', 'filler_count',
    'gaze_offset', 'eye_contact_pct', 'emotion_confidence',
    'head_tilt', 'shoulder_shift'
]


def load_dataset(path: str = "behavioral_data.csv") -> pd.DataFrame:
    """Load the generated behavioral dataset."""
    print(f"Loading dataset from: {path}")
    df = pd.read_csv(path)
    print(f"Loaded {len(df)} samples with {len(df.columns)} columns")
    return df


def prepare_data(df: pd.DataFrame) -> Tuple[Dict[str, np.ndarray], StandardScaler]:
    """
    Prepare train/test splits for each target.
    Uses a shared scaler for all features.
    """
    # Initialize scaler on all features
    scaler = StandardScaler()
    X_all = df[ALL_FEATURES].values
    scaler.fit(X_all)
    
    # Prepare datasets for each target
    datasets = {}
    
    for target, features in [
        ('voice', VOICE_FEATURES),
        ('facial', FACIAL_FEATURES),
        ('posture', POSTURE_FEATURES)
    ]:
        y = df[f'{target}_score'].values
        
        # Scale features
        feature_indices = [ALL_FEATURES.index(f) for f in features]
        X_scaled = scaler.transform(df[ALL_FEATURES].values)[:, feature_indices]
        
        # Train/Test split
        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
        )
        
        datasets[target] = {
            'X_train': X_train,
            'X_test': X_test,
            'y_train': y_train,
            'y_test': y_test,
            'features': features,
            'feature_indices': feature_indices
        }
    
    return datasets, scaler


def train_model(
    X_train: np.ndarray, 
    y_train: np.ndarray, 
    model_name: str
) -> Tuple[Any, Dict]:
    """
    Train a regression model with anti-overfitting measures.
    
    REGULARIZATION PARAMETERS:
      - max_depth=4: Shallow trees prevent memorization
      - min_samples_leaf=5: Ensures leaf nodes have enough samples
      - min_samples_split=10: Prevents splits on small groups
      - subsample=0.75: Stochastic boosting adds noise
      - learning_rate=0.05: Slower learning for better generalization
      - n_iter_no_change=15: Early stopping patience
    """
    print(f"\n{'='*60}")
    print(f"Training {model_name.upper()} Score Model")
    print(f"{'='*60}")
    
    # Anti-overfitting hyperparameters
    model = GradientBoostingRegressor(
        n_estimators=300,           # More trees with slower learning
        learning_rate=0.05,         # Slower learning rate
        max_depth=4,                # Shallower trees (was 5)
        min_samples_split=10,       # More samples to split (was 5)
        min_samples_leaf=5,         # More samples per leaf (was 3)
        subsample=0.75,             # Stochastic boosting (was 0.8)
        max_features='sqrt',        # Feature subsampling
        random_state=RANDOM_STATE,
        validation_fraction=VAL_SIZE,
        n_iter_no_change=15,        # Early stopping patience
        tol=1e-4,
        verbose=0
    )
    
    print(f"Model: GradientBoostingRegressor")
    print(f"Training samples: {len(X_train)}")
    print(f"Regularization: max_depth=4, min_samples_leaf=5, subsample=0.75")
    
    # Train
    model.fit(X_train, y_train)
    
    # Get actual number of estimators used (early stopping may reduce this)
    actual_estimators = model.n_estimators_
    print(f"Estimators used: {actual_estimators} (early stopping)")
    
    # Training set performance (to compare with test for overfitting)
    y_train_pred = model.predict(X_train)
    train_mae = mean_absolute_error(y_train, y_train_pred)
    train_r2 = r2_score(y_train, y_train_pred)
    
    # Cross-validation (most reliable metric)
    cv_mae_scores = cross_val_score(model, X_train, y_train, cv=CV_FOLDS, scoring='neg_mean_absolute_error')
    cv_r2_scores = cross_val_score(model, X_train, y_train, cv=CV_FOLDS, scoring='r2')
    
    cv_mae = -cv_mae_scores.mean()
    cv_mae_std = cv_mae_scores.std()
    cv_r2 = cv_r2_scores.mean()
    cv_r2_std = cv_r2_scores.std()
    
    print(f"\nTraining Performance:")
    print(f"  Train MAE: {train_mae:.3f}")
    print(f"  Train R2:  {train_r2:.4f}")
    
    print(f"\nCross-Validation ({CV_FOLDS}-fold):")
    print(f"  CV MAE: {cv_mae:.3f} (+/- {cv_mae_std:.3f})")
    print(f"  CV R2:  {cv_r2:.4f} (+/- {cv_r2_std:.4f})")
    
    train_metrics = {
        'train_mae': train_mae,
        'train_r2': train_r2,
        'cv_mae': cv_mae,
        'cv_mae_std': cv_mae_std,
        'cv_r2': cv_r2,
        'cv_r2_std': cv_r2_std,
        'n_estimators': actual_estimators
    }
    
    return model, train_metrics


def evaluate_model(
    model: Any, 
    X_train: np.ndarray,
    y_train: np.ndarray,
    X_test: np.ndarray, 
    y_test: np.ndarray,
    model_name: str,
    features: list,
    train_metrics: Dict
) -> Dict[str, float]:
    """
    Comprehensive model evaluation with overfitting detection.
    """
    
    y_pred = model.predict(X_test)
    y_pred = np.clip(y_pred, 0, 100)
    
    # Test set metrics
    test_mae = mean_absolute_error(y_test, y_pred)
    test_rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    test_r2 = r2_score(y_test, y_pred)
    test_evs = explained_variance_score(y_test, y_pred)
    
    print(f"\n{'-'*60}")
    print(f"{model_name.upper()} - TEST SET EVALUATION")
    print(f"{'-'*60}")
    
    print(f"\nAccuracy Metrics:")
    print(f"  Mean Absolute Error (MAE):     {test_mae:.3f}")
    print(f"  Root Mean Squared Error (RMSE): {test_rmse:.3f}")
    print(f"  R-squared (R2):                 {test_r2:.4f}")
    print(f"  Explained Variance Score:       {test_evs:.4f}")
    
    # Overfitting check: compare train vs test performance
    train_mae = train_metrics['train_mae']
    overfit_ratio = train_mae / test_mae if test_mae > 0 else 1.0
    overfit_gap = test_mae - train_mae
    
    print(f"\nOverfitting Analysis:")
    print(f"  Train MAE: {train_mae:.3f}")
    print(f"  Test MAE:  {test_mae:.3f}")
    print(f"  Gap:       {overfit_gap:.3f} (smaller is better)")
    print(f"  Ratio:     {overfit_ratio:.3f} (closer to 1.0 is better)")
    
    if overfit_gap < 0.5 and overfit_ratio > 0.85:
        print(f"  Status:    [OK] NO OVERFITTING DETECTED")
    elif overfit_gap < 1.0:
        print(f"  Status:    [WARN] SLIGHT OVERFITTING (acceptable)")
    else:
        print(f"  Status:    [BAD] OVERFITTING DETECTED")
    
    # Feature importance
    if hasattr(model, 'feature_importances_'):
        print(f"\nFeature Importance:")
        importances = model.feature_importances_
        for feat, imp in sorted(zip(features, importances), key=lambda x: -x[1]):
            bar = '#' * int(imp * 40)
            print(f"  {feat:20} {imp:.4f} {bar}")
    
    # Prediction distribution
    print(f"\nPrediction Quality:")
    residuals = y_test - y_pred
    print(f"  Mean Residual:   {residuals.mean():.3f} (should be ~0)")
    print(f"  Std Residual:    {residuals.std():.3f}")
    print(f"  Max Error:       {np.abs(residuals).max():.3f}")
    print(f"  Within 5 pts:    {(np.abs(residuals) <= 5).mean()*100:.1f}%")
    print(f"  Within 10 pts:   {(np.abs(residuals) <= 10).mean()*100:.1f}%")
    
    # Sample predictions
    print(f"\nSample Predictions (random 5):")
    idx = np.random.choice(len(y_test), 5, replace=False)
    print(f"  Actual:    {y_test[idx].round(1)}")
    print(f"  Predicted: {y_pred[idx].round(1)}")
    print(f"  Error:     {residuals[idx].round(1)}")
    
    return {
        'test_mae': test_mae,
        'test_rmse': test_rmse,
        'test_r2': test_r2,
        'test_evs': test_evs,
        'train_mae': train_mae,
        'cv_mae': train_metrics['cv_mae'],
        'overfit_gap': overfit_gap,
        'overfit_ratio': overfit_ratio,
        'within_5': (np.abs(residuals) <= 5).mean() * 100,
        'within_10': (np.abs(residuals) <= 10).mean() * 100
    }


def save_models(
    models: Dict[str, Any], 
    scaler: StandardScaler,
    feature_config: Dict[str, list],
    output_dir: str = "models"
) -> None:
    """Save trained models and scaler to disk."""
    
    os.makedirs(output_dir, exist_ok=True)
    
    for name, model in models.items():
        model_path = os.path.join(output_dir, f"{name}_model.joblib")
        joblib.dump(model, model_path)
        print(f"Saved {name} model to: {model_path}")
    
    scaler_path = os.path.join(output_dir, "scaler.joblib")
    joblib.dump(scaler, scaler_path)
    print(f"Saved scaler to: {scaler_path}")
    
    config_path = os.path.join(output_dir, "feature_config.joblib")
    joblib.dump({
        'voice_features': VOICE_FEATURES,
        'facial_features': FACIAL_FEATURES,
        'posture_features': POSTURE_FEATURES,
        'all_features': ALL_FEATURES,
        'feature_indices': feature_config
    }, config_path)
    print(f"Saved feature config to: {config_path}")


def main():
    """Main training pipeline with comprehensive reporting."""
    
    print("=" * 70)
    print("   INTERVIEW BEHAVIORAL SCORING - ML MODEL TRAINING v2.0")
    print("   Anti-Overfitting Configuration")
    print("=" * 70)
    
    # Load dataset
    df = load_dataset("behavioral_data.csv")
    
    # Show data statistics
    print(f"\nDataset Statistics:")
    print(f"  Total samples: {len(df)}")
    print(f"  Train samples: {int(len(df) * (1-TEST_SIZE))}")
    print(f"  Test samples:  {int(len(df) * TEST_SIZE)}")
    
    # Prepare data
    print("\nPreparing train/test splits...")
    datasets, scaler = prepare_data(df)
    
    # Train and evaluate models
    models = {}
    all_metrics = {}
    feature_indices = {}
    
    for target in ['voice', 'facial', 'posture']:
        data = datasets[target]
        
        # Train with anti-overfitting measures
        model, train_metrics = train_model(
            data['X_train'], 
            data['y_train'], 
            target
        )
        
        # Comprehensive evaluation
        metrics = evaluate_model(
            model,
            data['X_train'],
            data['y_train'],
            data['X_test'],
            data['y_test'],
            target,
            data['features'],
            train_metrics
        )
        
        models[target] = model
        all_metrics[target] = metrics
        feature_indices[target] = data['feature_indices']
    
    # ═══════════════════════════════════════════════════════════════
    # FINAL SUMMARY
    # ═══════════════════════════════════════════════════════════════
    
    print("\n" + "=" * 70)
    print("   TRAINING SUMMARY")
    print("=" * 70)
    
    print("+-------------+----------+----------+----------+----------+-----------+")
    print("| Model       | Test MAE | Test R2  | CV MAE   | Overfit  | Status    |")
    print("+-------------+----------+----------+----------+----------+-----------+")
    
    all_good = True
    for target, m in all_metrics.items():
        status = "[OK]" if m['overfit_gap'] < 0.5 else "[WARN]" if m['overfit_gap'] < 1.0 else "[BAD]"
        if m['overfit_gap'] >= 1.0:
            all_good = False
        print(f"| {target.upper():11} | {m['test_mae']:8.3f} | {m['test_r2']:8.4f} | {m['cv_mae']:8.3f} | {m['overfit_gap']:8.3f} | {status:9} |")
    
    print("+-------------+----------+----------+----------+----------+-----------+")
    
    # Averages
    avg_mae = np.mean([m['test_mae'] for m in all_metrics.values()])
    avg_r2 = np.mean([m['test_r2'] for m in all_metrics.values()])
    avg_cv = np.mean([m['cv_mae'] for m in all_metrics.values()])
    avg_gap = np.mean([m['overfit_gap'] for m in all_metrics.values()])
    
    print(f"\n  Average Test MAE:    {avg_mae:.3f}")
    print(f"  Average Test R2:     {avg_r2:.4f}")
    print(f"  Average CV MAE:      {avg_cv:.3f}")
    print(f"  Average Overfit Gap: {avg_gap:.3f}")
    
    print("\n+-------------+------------+------------+")
    print("| Model       | Within 5pt | Within 10pt|")
    print("+-------------+------------+------------+")
    for target, m in all_metrics.items():
        print(f"| {target.upper():11} | {m['within_5']:9.1f}% | {m['within_10']:9.1f}% |")
    print("+-------------+------------+------------+")
    
    # Model Quality Assessment
    print("\n" + "-" * 70)
    print("MODEL QUALITY ASSESSMENT")
    print("-" * 70)
    
    if avg_mae < 3.0 and avg_r2 > 0.90 and avg_gap < 0.5:
        print("\n  EXCELLENT: Production-ready models with no overfitting")
    elif avg_mae < 4.0 and avg_r2 > 0.85 and avg_gap < 1.0:
        print("\n  GOOD: Models are well-generalized and ready for deployment")
    elif avg_mae < 5.0 and avg_r2 > 0.80:
        print("\n  ACCEPTABLE: Models work but could be improved")
    else:
        print("\n  NEEDS WORK: Consider more data or hyperparameter tuning")
    
    # Save models
    print("\n" + "-" * 70)
    print("Saving models to ./models/")
    print("-" * 70)
    save_models(models, scaler, feature_indices)
    
    print("\n" + "=" * 70)
    print("   TRAINING COMPLETE")
    print("=" * 70)
    print("\nExported files:")
    print("  - models/voice_model.joblib")
    print("  - models/facial_model.joblib")
    print("  - models/posture_model.joblib")
    print("  - models/scaler.joblib")
    print("  - models/feature_config.joblib")
    
    return models, scaler, all_metrics


if __name__ == "__main__":
    np.random.seed(RANDOM_STATE)
    models, scaler, metrics = main()
