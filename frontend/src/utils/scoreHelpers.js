/**
 * Frontend Score Helpers
 * 
 * NOTE: Voice, Facial, and Posture scoring is now handled by the ML microservice.
 * These frontend utilities are kept for:
 *   1. Display formatting (getScoreInfo)
 *   2. Real-time UI feedback before final ML scoring (emotionToScore)
 *   3. Fallback/preview calculations when ML service data isn't available yet
 * 
 * The authoritative scores come from the backend scoreAggregator.js which calls
 * the Python ML inference service.
 */

/**
 * Returns color class and label based on score range.
 * Used for UI display of scores throughout the application.
 * 
 * @param {number} score - Score from 0-100
 * @returns {{ color: string, label: string, bgClass: string }}
 */
export const getScoreInfo = (score) => {
    if (score >= 90) return { color: 'text-emerald-300', label: 'Exceptional', bgClass: 'bg-emerald-500/20' };
    if (score >= 75) return { color: 'text-green-400', label: 'Strong', bgClass: 'bg-green-500/20' };
    if (score >= 60) return { color: 'text-blue-400', label: 'Competent', bgClass: 'bg-blue-500/20' };
    if (score >= 40) return { color: 'text-yellow-400', label: 'Developing', bgClass: 'bg-yellow-500/20' };
    return { color: 'text-red-400', label: 'Needs Improvement', bgClass: 'bg-red-500/20' };
};

/**
 * Returns confidence level display info.
 * @param {string} level - 'High', 'Medium', or 'Low'
 * @returns {{ color: string, bgClass: string, icon: string }}
 */
export const getConfidenceLevelInfo = (level) => {
    const levels = {
        'High': { color: 'text-green-400', bgClass: 'bg-green-500/20', icon: '✓' },
        'Medium': { color: 'text-yellow-400', bgClass: 'bg-yellow-500/20', icon: '○' },
        'Medium-High': { color: 'text-green-300', bgClass: 'bg-green-400/20', icon: '◐' },
        'Medium-Low': { color: 'text-orange-400', bgClass: 'bg-orange-500/20', icon: '◑' },
        'Low': { color: 'text-red-400', bgClass: 'bg-red-500/20', icon: '✗' }
    };
    return levels[level] || levels['Medium'];
};

/**
 * Maps facial emotion to a quick confidence indicator.
 * Used for real-time UI feedback during the interview.
 * Final facial scoring comes from ML service.
 * 
 * @param {string} emotion - Detected emotion
 * @returns {number} Preliminary score from 0-100
 */
export const emotionToScore = (emotion) => {
    if (!emotion || emotion === 'no_face') return 0;

    const mapping = {
        neutral: 70,
        happy: 90,
        surprised: 60,
        sad: 35,
        fearful: 30,
        angry: 35,
        disgusted: 40
    };
    return mapping[emotion] || 50;
};

/**
 * Quick voice score estimate for real-time UI feedback.
 * The authoritative voice score comes from the ML microservice.
 * 
 * @param {object} metrics
 * @param {number} metrics.wpm - Words per minute
 * @param {number} metrics.pauseCount - Number of pauses > 1.5s
 * @param {number} metrics.fillerCount - Number of filler words
 * @returns {number} Preliminary voice score 0-100
 * @deprecated Use ML service scores from backend for final results
 */
export const calculateVoiceScorePreview = ({ wpm = 0, pauseCount = 0, fillerCount = 0 }) => {
    let paceScore = 100;
    if (wpm < 80 || wpm > 200) paceScore = 40;
    else if (wpm < 100 || wpm > 180) paceScore = 60;
    else if (wpm >= 120 && wpm <= 160) paceScore = 100;
    else paceScore = 80;

    let pauseScore = 100;
    if (pauseCount > 6) pauseScore = 30;
    else if (pauseCount > 3) pauseScore = 60;

    let fillerScore = 100;
    if (fillerCount > 5) fillerScore = 30;
    else if (fillerCount > 3) fillerScore = 50;
    else if (fillerCount > 1) fillerScore = 70;

    return Math.round((paceScore * 0.4 + pauseScore * 0.3 + fillerScore * 0.3));
};

// Keep legacy export for backward compatibility
export const calculateVoiceScore = calculateVoiceScorePreview;

/**
 * Quick posture score estimate for real-time UI feedback.
 * The authoritative posture score comes from the ML microservice.
 * 
 * @param {object} landmarks - Key posture landmarks
 * @param {number} landmarks.shoulderDiff - Y-difference between shoulders (0-1)
 * @param {number} landmarks.headTilt - Y-difference between ears (0-1)
 * @param {number} landmarks.noseOffset - X-offset of nose from center (0-0.5)
 * @returns {number} Preliminary posture score 0-100
 * @deprecated Use ML service scores from backend for final results
 */
export const calculatePostureScorePreview = ({ shoulderDiff = 0, headTilt = 0, noseOffset = 0 }) => {
    const shoulderScore = Math.max(0, 100 - (shoulderDiff * 600));
    const headScore = Math.max(0, 100 - (headTilt * 600));
    const noseScore = Math.max(0, 100 - (noseOffset * 400));

    const combined = (shoulderScore * 0.4) + (headScore * 0.3) + (noseScore * 0.3);

    return Math.round(Math.min(100, Math.max(0, combined)));
};

// Keep legacy export for backward compatibility
export const calculatePostureScore = calculatePostureScorePreview;

/**
 * Format ML feedback issues into a readable list.
 * @param {Array} issues - Array of issue strings from ML service
 * @returns {string} Formatted string for display
 */
export const formatFeedbackIssues = (issues) => {
    if (!issues || issues.length === 0) return '';
    return issues.map(issue => `• ${issue}`).join('\n');
};

/**
 * Format ML feedback strengths into a readable list.
 * @param {Array} strengths - Array of strength strings from ML service
 * @returns {string} Formatted string for display
 */
export const formatFeedbackStrengths = (strengths) => {
    if (!strengths || strengths.length === 0) return '';
    return strengths.map(strength => `✓ ${strength}`).join('\n');
};

/**
 * Get category icon for display.
 * @param {string} category - Category name
 * @returns {string} Icon emoji
 */
export const getCategoryIcon = (category) => {
    const icons = {
        answerQuality: '📝',
        deliveryConfidence: '🎯',
        communicationClarity: '🗣️',
        nonVerbalPresence: '👤',
        overall: '⭐',
        voice: '🎤',
        facial: '😊',
        posture: '🧍'
    };
    return icons[category] || '📊';
};
