/**
 * @module services/scoreAggregator
 * 
 * Production-grade interview scoring engine.
 * 
 * ARCHITECTURE (ML-Powered):
 *   1. Extract raw behavioral signals from input data
 *   2. Call ML microservice for Voice, Facial, and Posture scores
 *   3. Merge ML predictions with Answer Quality from Gemini API
 *   4. Compute final weighted recruiter score
 *   5. Generate comprehensive feedback from ML insights
 *
 * Category Weights (sum = 1.0):
 *   answerQuality        45%  (from Gemini API - UNCHANGED)
 *   deliveryConfidence   25%  (ML-powered)
 *   communicationClarity 20%  (ML-powered)
 *   nonVerbalPresence    10%  (ML-powered)
 */

const axios = require('axios');

// ML Service Configuration
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
const ML_TIMEOUT = 5000; // 5 second timeout

// ─────────────────────────────────────────────
// 1. UTILITY HELPERS
// ─────────────────────────────────────────────

/** Clamp a value between lo and hi. */
const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

/** Safe average — handles empty arrays and missing keys */
const safeAvg = (arr, key) => {
    const nums = (arr || []).map(x => Number(key ? x[key] : x) || 0);
    return nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
};

/** Multi-key average — tries multiple field names, returns first non-zero */
const safeAvgMulti = (arr, ...keys) => {
    for (const key of keys) {
        const v = safeAvg(arr, key);
        if (v > 0) return v;
    }
    return 0;
};

/** Pass-through normalization, just clamp to 0-100. */
const normDirect = (v) => clamp(Number(v) || 0);

// ─────────────────────────────────────────────
// 2. ML SERVICE CLIENT
// ─────────────────────────────────────────────

/**
 * Extract raw behavioral signals for ML service input.
 */
const extractBehavioralSignals = (facialData, postureData, voiceData) => {
    // Extract voice metrics (may be nested inside metrics object)
    const voiceMetrics = (voiceData || []).map(v => v.metrics || v);
    
    // WPM - Words per minute
    const wpm = safeAvg(voiceMetrics, 'wpm') || 130;
    
    // Pitch variance - vocal dynamism
    const pitchVariance = safeAvg(voiceMetrics, 'pitchVariance') || 50;
    
    // Pause duration - average silence between phrases
    const pauseDuration = safeAvg(voiceMetrics, 'pauseDuration') || 1.0;
    
    // Filler count - "um", "uh", "like" per minute
    const fillerCount = Math.round(safeAvg(voiceMetrics, 'fillerCount') || 0);
    
    // Gaze offset - distance from center gaze in pixels
    const gazeOffset = safeAvg(facialData, 'gazeOffset') || 
                       safeAvg(facialData, 'gaze_offset') || 30;
    
    // Eye contact percentage
    const eyeContactPct = safeAvg(facialData, 'eyeContact') || 
                          safeAvg(facialData, 'eye_contact_pct') ||
                          safeAvg(facialData, 'score') * 0.9 || 65;
    
    // Emotion confidence - clarity of facial expressions
    const emotionConfidence = safeAvg(facialData, 'emotionConfidence') ||
                              safeAvg(facialData, 'emotion_confidence') ||
                              safeAvg(facialData, 'confidence') || 0.7;
    
    // Head tilt angle in degrees
    const headTilt = safeAvg(postureData, 'headTilt') ||
                     safeAvg(postureData, 'head_tilt') || 5;
    
    // Shoulder shift in pixels
    const shoulderShift = safeAvg(postureData, 'shoulderShift') ||
                          safeAvg(postureData, 'shoulder_shift') ||
                          safeAvg(postureData, 'shoulderDiff') || 12;
    
    return {
        wpm: clamp(wpm, 60, 220),
        pitch_variance: clamp(pitchVariance, 5, 120),
        pause_duration: clamp(pauseDuration, 0.1, 4.0),
        filler_count: Math.min(fillerCount, 20),
        gaze_offset: clamp(gazeOffset, 0, 150),
        eye_contact_pct: clamp(eyeContactPct, 10, 98),
        emotion_confidence: clamp(emotionConfidence, 0.2, 0.99),
        head_tilt: clamp(headTilt, 0, 45),
        shoulder_shift: clamp(shoulderShift, 0, 60)
    };
};

/**
 * Call ML microservice for behavioral score predictions.
 * Returns predicted scores and contextual feedback.
 */
const callMLService = async (behavioralSignals) => {
    console.log('\n' + '='.repeat(60));
    console.log('[NODE.JS] ML SERVICE REQUEST');
    console.log('='.repeat(60));
    console.log('[NODE.JS] Endpoint:', `${ML_SERVICE_URL}/analyze-behavior`);
    console.log('[NODE.JS] Behavioral Signals Sent:');
    console.log(JSON.stringify(behavioralSignals, null, 2));
    console.log('-'.repeat(60));
    
    try {
        const startTime = Date.now();
        const response = await axios.post(
            `${ML_SERVICE_URL}/analyze-behavior`,
            behavioralSignals,
            { timeout: ML_TIMEOUT }
        );
        const elapsed = Date.now() - startTime;
        
        console.log('\n' + '='.repeat(60));
        console.log('[NODE.JS] ML SERVICE RESPONSE (Success)');
        console.log('='.repeat(60));
        console.log(`[NODE.JS] Response Time: ${elapsed}ms`);
        console.log('\n' + '*'.repeat(60));
        console.log('*  [ML MODEL] PREDICTED SCORES                              *');
        console.log('*'.repeat(60));
        console.log(`*  [ML MODEL] Voice Score:   ${response.data.voice_score}`);
        console.log(`*  [ML MODEL] Facial Score:  ${response.data.facial_score}`);
        console.log(`*  [ML MODEL] Posture Score: ${response.data.posture_score}`);
        console.log('*'.repeat(60));
        console.log('[NODE.JS] Confidence Level:', response.data.confidence_level);
        console.log('-'.repeat(60));
        
        return {
            success: true,
            data: response.data
        };
    } catch (error) {
        console.error('\n' + '='.repeat(60));
        console.error('[NODE.JS] ML SERVICE ERROR');
        console.error('='.repeat(60));
        console.error('[NODE.JS] Error:', error.message);
        console.error('[NODE.JS] Using fallback scoring...');
        console.error('-'.repeat(60));
        
        // Fallback to simple heuristic scoring if ML service unavailable
        const fallbackScores = generateFallbackScores(behavioralSignals);
        console.log('\n' + '*'.repeat(60));
        console.log('*  [FALLBACK] HEURISTIC SCORES (ML Service Unavailable)     *');
        console.log('*'.repeat(60));
        console.log(`*  [FALLBACK] Voice Score:   ${fallbackScores.voice_score}`);
        console.log(`*  [FALLBACK] Facial Score:  ${fallbackScores.facial_score}`);
        console.log(`*  [FALLBACK] Posture Score: ${fallbackScores.posture_score}`);
        console.log('*'.repeat(60));
        
        return {
            success: false,
            error: error.message,
            data: fallbackScores
        };
    }
};

/**
 * Fallback scoring when ML service is unavailable.
 * Uses simple heuristics to maintain service availability.
 * EASIER VERSION: More forgiving thresholds
 */
const generateFallbackScores = (signals) => {
    // Easier scoring — more forgiving thresholds
    const voiceScore = clamp(
        (signals.wpm >= 60 && signals.wpm <= 200 ? 75 : 50) * 0.3 +
        (signals.filler_count <= 6 ? 75 : 45) * 0.3 +
        (signals.pause_duration <= 2.0 ? 75 : 50) * 0.2 +
        (signals.pitch_variance >= 20 ? 70 : 45) * 0.2
    );
    
    const facialScore = clamp(
        signals.eye_contact_pct * 0.5 +
        (100 - signals.gaze_offset * 0.3) * 0.3 +
        signals.emotion_confidence * 100 * 0.2
    );
    
    const postureScore = clamp(
        (100 - signals.head_tilt * 1.5) * 0.4 +
        (100 - signals.shoulder_shift * 0.8) * 0.35 +
        (100 - signals.gaze_offset * 0.3) * 0.25
    );
    
    return {
        voice_score: Math.round(voiceScore),
        facial_score: Math.round(facialScore),
        posture_score: Math.round(postureScore),
        voice_feedback: {
            score: voiceScore,
            feedback: 'Good effort! Your voice came through clearly.',
            issues: [],
            strengths: []
        },
        facial_feedback: {
            score: facialScore,
            feedback: 'Good facial presence. Keep looking at the camera.',
            issues: [],
            strengths: []
        },
        posture_feedback: {
            score: postureScore,
            feedback: 'Your posture was decent. Sit upright for best results.',
            issues: [],
            strengths: []
        },
        overall_feedback: 'Great effort! You completed the interview.',
        confidence_level: 'Medium'
    };
};

// ─────────────────────────────────────────────
// 4. RISK FLAG DETECTOR
// ─────────────────────────────────────────────

const detectRiskFlags = (mlScores, categoryScores, signals) => {
    const flags = [];

    // EASIER THRESHOLDS: Much more forgiving
    if (signals.eye_contact_pct < 25)
        flags.push('Low eye contact — try looking at the camera lens');
    if (categoryScores.answerQuality < 30)
        flags.push('Answers could be more detailed — add more examples');
    if (signals.filler_count > 8)
        flags.push('Reduce filler words — "um", "uh", "like" usage');
    if (mlScores.posture_score < 25)
        flags.push('Posture could improve — sit upright and face camera');
    if (signals.pitch_variance < 10)
        flags.push('Add vocal variety — vary your tone and pace');
    if (signals.wpm < 70 || signals.wpm > 220)
        flags.push('Speak at natural pace — aim for 80-160 WPM');
    if (categoryScores.answerQuality < 25)
        flags.push('Focus on answering the question directly');
    if (mlScores.voice_score < 25)
        flags.push('Speak more clearly and loudly');

    return flags;
};

// ─────────────────────────────────────────────
// 5. CONFIDENCE LEVEL CLASSIFIER
// ─────────────────────────────────────────────

const classifyConfidence = (finalScore, categoryScores, riskFlags) => {
    const cats = Object.values(categoryScores);
    const minCat = Math.min(...cats);
    const flagCount = riskFlags.length;

    // EASIER THRESHOLDS: More forgiving scoring
    if (finalScore >= 65 && minCat >= 40 && flagCount <= 2) return 'High';
    if (finalScore < 35 || minCat < 20 || flagCount >= 4) return 'Low';
    return 'Medium';
};

// ─────────────────────────────────────────────
// 6. STRENGTHS / WEAKNESSES / SUGGESTIONS
// ─────────────────────────────────────────────

const generateStrengths = (mlData, categoryScores, signals) => {
    const s = [];
    
    // Answer quality strengths
    if (categoryScores.answerQuality >= 75) 
        s.push('Strong, relevant answers with clear structure');
    
    // ML-based strengths
    if (mlData.voice_feedback?.strengths?.length > 0)
        s.push(...mlData.voice_feedback.strengths);
    if (mlData.facial_feedback?.strengths?.length > 0)
        s.push(...mlData.facial_feedback.strengths);
    if (mlData.posture_feedback?.strengths?.length > 0)
        s.push(...mlData.posture_feedback.strengths);
    
    // Category-level strengths
    if (categoryScores.deliveryConfidence >= 75) 
        s.push('Confident delivery with good vocal variety');
    if (categoryScores.communicationClarity >= 75) 
        s.push('Clear communication with minimal filler words');
    if (categoryScores.nonVerbalPresence >= 75) 
        s.push('Professional non-verbal presence and posture');
    
    // Signal-based strengths
    if (signals.wpm >= 70 && signals.wpm <= 170) 
        s.push('Speaking pace was naturally optimal');
    if (signals.filler_count < 2) 
        s.push('Very few filler words detected');
    
    if (s.length === 0) s.push('Completed the full interview session');
    
    // Remove duplicates
    return [...new Set(s)];
};

const generateWeaknesses = (mlData, categoryScores, signals) => {
    const w = [];
    
    // Answer quality weaknesses
    if (categoryScores.answerQuality < 50) 
        w.push('Answers lacked depth or relevance to the questions');
    
    // ML-based weaknesses (issues)
    if (mlData.voice_feedback?.issues?.length > 0)
        w.push(...mlData.voice_feedback.issues.slice(0, 2));
    if (mlData.facial_feedback?.issues?.length > 0)
        w.push(...mlData.facial_feedback.issues.slice(0, 2));
    if (mlData.posture_feedback?.issues?.length > 0)
        w.push(...mlData.posture_feedback.issues.slice(0, 2));
    
    // Category-level weaknesses
    if (categoryScores.deliveryConfidence < 50) 
        w.push('Delivery showed signs of nervousness or hesitation');
    if (categoryScores.communicationClarity < 50) 
        w.push('Communication was unclear — frequent pauses or fillers');
    if (categoryScores.nonVerbalPresence < 50) 
        w.push('Non-verbal signals indicated discomfort or distraction');
    
    // Remove duplicates
    return [...new Set(w)];
};

const generateSuggestions = (mlData, categoryScores, signals) => {
    const tips = [];
    
    if (categoryScores.answerQuality < 65)
        tips.push('Focus on providing concrete examples and measurable outcomes in your answers');
    if (categoryScores.deliveryConfidence < 65)
        tips.push('Record yourself answering questions and review to build delivery confidence');
    if (categoryScores.communicationClarity < 65)
        tips.push('Slow down, pause intentionally, and replace filler words with brief silences');
    if (categoryScores.nonVerbalPresence < 65)
        tips.push('Practice maintaining eye contact with the camera and sitting upright');
    if (signals.filler_count > 3)
        tips.push('Work on eliminating filler words — try the "pause instead of um" technique');
    if (signals.eye_contact_pct < 50)
        tips.push('Place a small sticker near your webcam as an eye-contact anchor point');
    if (mlData.posture_score < 60)
        tips.push('Sit with your back against the chair and keep shoulders level during interviews');
    
    if (tips.length === 0)
        tips.push('Keep practicing with mock interviews to maintain your strong performance');
    
    return tips;
};

// ─────────────────────────────────────────────
// 7. RECRUITER SUMMARY GENERATOR
// ─────────────────────────────────────────────

const tierLabel = (score) => {
    if (score >= 90) return 'exceptional';
    if (score >= 75) return 'strong';
    if (score >= 60) return 'competent';
    if (score >= 40) return 'developing';
    return 'below expectations';
};

const generateRecruiterSummary = (finalScore, categoryScores, confidenceLevel, strengths, weaknesses) => {
    const overall = tierLabel(finalScore);
    const best = Object.entries(categoryScores).sort((a, b) => b[1] - a[1])[0];
    const worst = Object.entries(categoryScores).sort((a, b) => a[1] - b[1])[0];

    const catLabels = {
        answerQuality: 'answer quality',
        deliveryConfidence: 'delivery confidence',
        communicationClarity: 'communication clarity',
        nonVerbalPresence: 'non-verbal presence'
    };

    let summary = `The candidate demonstrated ${overall} overall performance (${finalScore}/100) with ${confidenceLevel.toLowerCase()} hiring confidence. `;
    summary += `Their strongest area was ${catLabels[best[0]]} (${best[1]}/100)`;

    if (best[0] !== worst[0] && worst[1] < 65) {
        summary += `, while ${catLabels[worst[0]]} (${worst[1]}/100) needs the most improvement`;
    }
    summary += '. ';

    if (strengths.length > 0) {
        summary += `Key highlights: ${strengths.slice(0, 2).join('; ').toLowerCase()}. `;
    }
    if (weaknesses.length > 0 && finalScore < 75) {
        summary += `Areas of concern: ${weaknesses.slice(0, 2).join('; ').toLowerCase()}.`;
    }

    return summary.trim();
};

// ─────────────────────────────────────────────
// 8. FEEDBACK MESSAGE GENERATORS
// ─────────────────────────────────────────────

const getFeedbackMessage = (category, score, mlFeedback = null) => {
    // If ML feedback is available for this category, use it
    if (mlFeedback?.feedback) {
        return mlFeedback.feedback;
    }
    
    const messages = {
        answerQuality: {
            90: 'Excellent answer quality! Clear, relevant, and well-structured with great examples.',
            75: 'Good answer quality. Your responses were relevant and well-organized.',
            60: 'Decent answer quality. Add more specific examples to strengthen responses.',
            40: 'Your answer was related to the question. Add more detail and examples.',
            0:  'Try to relate your answers more directly to the questions asked.'
        },
        deliveryConfidence: {
            90: 'Great delivery! You spoke with confidence and clarity.',
            75: 'Good delivery. You appeared comfortable and confident.',
            60: 'Your delivery was okay. Try to speak with more confidence.',
            40: 'Work on speaking more confidently. You seemed a bit nervous.',
            0:  'Take a deep breath and try to relax when speaking.'
        },
        communicationClarity: {
            90: 'Excellent communication! Clear, well-paced, and easy to follow.',
            75: 'Good communication. Your pace and clarity were solid.',
            60: 'Your communication was decent. Slow down a bit and reduce pauses.',
            40: 'Work on speaking more clearly. Slow down and minimize "um"s and "uh"s.',
            0:  'Focus on speaking clearly at a steady, natural pace.'
        },
        nonVerbalPresence: {
            90: 'Excellent non-verbal presence! Great eye contact and posture.',
            75: 'Good non-verbal signals. You maintained good posture and eye contact.',
            60: 'Your non-verbal presence was okay. Try better eye contact.',
            40: 'Work on maintaining better eye contact with the camera.',
            0:  'Look at the camera and sit upright to improve your presence.'
        },
        overall: {
            90: 'Excellent interview performance! You did great!',
            75: 'Strong overall performance. Great job!',
            60: 'Good performance. Keep practicing to get even better.',
            40: 'Decent effort. With more practice, you\'ll improve significantly.',
            0:  'Keep practicing! You\'ll do better next time.'
        }
    };

    const tiers = messages[category] || messages.overall;
     for (const [threshold, msg] of Object.entries(tiers).sort((a, b) => Number(b[0]) - Number(a[0]))) {
         if (score >= Number(threshold)) return msg;
     }
     return tiers[0];
 };

// ─────────────────────────────────────────────
// 9. COACHING ENHANCEMENT HELPERS
// ─────────────────────────────────────────────

/**
 * Parse improvements from feedback text.
 * Extracts bullet points and actionable suggestions.
 */
const parseImprovementsFromFeedback = (feedback) => {
    if (!feedback || typeof feedback !== 'string') return [];
    
    // Split by lines and extract bullet points
    const lines = feedback.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);
    
    // Extract lines that start with bullet points
    const bullets = lines.filter(line => /^[-•*]/.test(line))
        .map(line => line.replace(/^[-•*]\s*/, '').trim())
        .slice(0, 3); // Limit to top 3
    
    // If no explicit bullets, extract numbered points
    if (bullets.length === 0) {
        const numbered = lines.filter(line => /^\d+\./.test(line))
            .map(line => line.replace(/^\d+\.\s*/, '').trim())
            .slice(0, 3);
        return numbered;
    }
    
    return bullets;
};

/**
 * Generate a suggested answer based on feedback and original answer.
 */
const generateSuggestedAnswer = (questionData) => {
    const feedback = questionData.detailedFeedback || questionData.feedback || '';
    const originalAnswer = questionData.transcription || '';
    
    if (!feedback) {
        return 'Practice your answer with more specific examples and measurable outcomes.';
    }
    
    const suggestions = [];
    
    // Analyze feedback for specific issues and build suggestions
    if (feedback.toLowerCase().includes('metric') || feedback.toLowerCase().includes('number') || feedback.toLowerCase().includes('quantif')) {
        suggestions.push('add quantifiable results (percentages, dollar amounts, timeframes)');
    }
    if (feedback.toLowerCase().includes('specific') || feedback.toLowerCase().includes('concrete') || feedback.toLowerCase().includes('example')) {
        suggestions.push('include concrete examples from your experience');
    }
    if (feedback.toLowerCase().includes('structure') || feedback.toLowerCase().includes('clear') || feedback.toLowerCase().includes('organize')) {
        suggestions.push('structure your response with a clear opening, examples, and conclusion');
    }
    if (feedback.toLowerCase().includes('relevance') || feedback.toLowerCase().includes('relevant')) {
        suggestions.push('directly address the question being asked');
    }
    if (feedback.toLowerCase().includes('depth') || feedback.toLowerCase().includes('deep') || feedback.toLowerCase().includes('detail')) {
        suggestions.push('expand with more depth and detail');
    }
    
    if (suggestions.length === 0) {
        suggestions.push('provide more detail and specific examples');
    }
    
    // Build suggested answer
    const actionItems = suggestions.slice(0, 2).join(', ');
    return `Expand your answer to ${actionItems}. Aim for 60-90 seconds with specific metrics and results.`;
};

// ═════════════════════════════════════════════
//  MAIN AGGREGATION FUNCTION
// ═════════════════════════════════════════════

/**
 * Aggregates all AI analysis scores into a unified, recruiter-grade result.
 * Uses ML microservice for Voice, Facial, and Posture scoring.
 * Answer Quality continues to come from Gemini API.
 *
 * @param {object} data
 * @param {Array}  data.perQuestionData  – LLM evaluations per question (from Gemini)
 * @param {Array}  data.facialData       – { score, emotion, eyeContact, gazeOffset, emotionConfidence } per question
 * @param {Array}  data.postureData      – { score, headTilt, shoulderShift } per question
 * @param {Array}  data.voiceData        – { score, metrics: { wpm, fillerCount, pauseCount, pitchVariance, pauseDuration } } per question
 * @returns {Promise<object>} Full evaluation result
 */
const aggregateScores = async ({ perQuestionData = [], facialData = [], postureData = [], voiceData = [] }) => {
    
    console.log('\n' + '#'.repeat(70));
    console.log('[NODE.JS] SCORE AGGREGATION STARTED');
    console.log('#'.repeat(70));
    console.log(`[NODE.JS] Input Data Summary:`);
    console.log(`  - Per-Question Data: ${perQuestionData.length} questions`);
    console.log(`  - Facial Data Points: ${facialData.length}`);
    console.log(`  - Posture Data Points: ${postureData.length}`);
    console.log(`  - Voice Data Points: ${voiceData.length}`);

    // ── A. Extract Answer Quality from Gemini (UNCHANGED) ────────
    const avgAnswerScore   = safeAvgMulti(perQuestionData, 'overallAnswerScore', 'answerScore');
    const avgRelevance     = safeAvgMulti(perQuestionData, 'content_score', 'relevanceScore');
    const avgCommunication = safeAvgMulti(perQuestionData, 'clarity_score', 'communicationScore');
    
    console.log('\n[NODE.JS] Gemini Answer Quality Metrics (UNCHANGED):');
    console.log(`  - Avg Answer Score:   ${avgAnswerScore.toFixed(2)}`);
    console.log(`  - Avg Relevance:      ${avgRelevance.toFixed(2)}`);
    console.log(`  - Avg Communication:  ${avgCommunication.toFixed(2)}`);
    
    // ── B. Extract raw behavioral signals for ML ─────────────────
    const behavioralSignals = extractBehavioralSignals(facialData, postureData, voiceData);
    
    console.log('\n[NODE.JS] Extracted Behavioral Signals for ML:');
    console.log(`  - WPM:               ${behavioralSignals.wpm}`);
    console.log(`  - Pitch Variance:    ${behavioralSignals.pitch_variance}`);
    console.log(`  - Pause Duration:    ${behavioralSignals.pause_duration}`);
    console.log(`  - Filler Count:      ${behavioralSignals.filler_count}`);
    console.log(`  - Gaze Offset:       ${behavioralSignals.gaze_offset}`);
    console.log(`  - Eye Contact %:     ${behavioralSignals.eye_contact_pct}`);
    console.log(`  - Emotion Confidence:${behavioralSignals.emotion_confidence}`);
    console.log(`  - Head Tilt:         ${behavioralSignals.head_tilt}`);
    console.log(`  - Shoulder Shift:    ${behavioralSignals.shoulder_shift}`);
    
    // ── C. Call ML Service for non-verbal scores ─────────────────
    const mlResult = await callMLService(behavioralSignals);
    const mlData = mlResult.data;
    
    // Log ML service status
    if (!mlResult.success) {
        console.warn(`[NODE.JS] WARNING: ML Service unavailable, using fallback: ${mlResult.error}`);
    } else {
        console.log('[NODE.JS] ML Service call successful');
    }
    
    // ── D. Extract ML-predicted scores ───────────────────────────
    const voiceScore = Math.round(mlData.voice_score);
    const facialScore = Math.round(mlData.facial_score);
    const postureScore = Math.round(mlData.posture_score);
    
     // ── E. Compute category scores ───────────────────────────────
    // Answer Quality: From Gemini API (45% weight)
    const answerQualityScore = clamp(
        normDirect(avgAnswerScore) * 0.50 + 
        normDirect(avgRelevance) * 0.30 + 
        normDirect(avgCommunication) * 0.20
    );
    
     // Delivery Confidence: From ML (25% weight)
     // Combines facial expressions with voice dynamics
     // CRITICAL FIX: Only penalize for low facial/voice, but require voice > 0
     const deliveryConfidenceScore = voiceScore > 0
         ? clamp(
             facialScore * 0.45 + 
             voiceScore * 0.55
         )
         : 0;  // No delivery confidence if no voice detected
    
     // Communication Clarity: From ML (20% weight)
     // Primarily voice-based with some facial input
     // CRITICAL FIX: Only give communication clarity if voiceScore > 0 (user has spoken)
     const communicationClarityScore = voiceScore > 0 
         ? clamp(
             voiceScore * 0.70 + 
             normDirect(avgCommunication) * 0.30
         )
         : 0;  // No score if no voice detected
    
     // Non-Verbal Presence: From ML (10% weight)
     // Posture and facial presence
     // CRITICAL FIX: Require minimum facial score to indicate face was actually detected
     const nonVerbalPresenceScore = facialScore > 0 && postureScore > 0
         ? clamp(
             postureScore * 0.55 + 
             facialScore * 0.45
         )
         : 0;  // No presence score if face not detected
    
    const categoryScores = {
        answerQuality: Math.round(answerQualityScore),
        deliveryConfidence: Math.round(deliveryConfidenceScore),
        communicationClarity: Math.round(communicationClarityScore),
        nonVerbalPresence: Math.round(nonVerbalPresenceScore)
    };

    // ── G. Compute final weighted score ──────────────────────────
    const WEIGHTS = {
        answerQuality:        0.45,
        deliveryConfidence:   0.25,
        communicationClarity: 0.20,
        nonVerbalPresence:    0.10
    };

    const finalScore = Math.round(clamp(
        categoryScores.answerQuality        * WEIGHTS.answerQuality +
        categoryScores.deliveryConfidence   * WEIGHTS.deliveryConfidence +
        categoryScores.communicationClarity * WEIGHTS.communicationClarity +
        categoryScores.nonVerbalPresence    * WEIGHTS.nonVerbalPresence
    ));

    console.log('\n' + '='.repeat(60));
    console.log('[NODE.JS] FINAL SCORING RESULTS');
    console.log('='.repeat(60));
    console.log('[NODE.JS] ML-Predicted Scores:');
    console.log(`  - Voice Score:   ${voiceScore} (ML)`);
    console.log(`  - Facial Score:  ${facialScore} (ML)`);
    console.log(`  - Posture Score: ${postureScore} (ML)`);
    console.log('\n[NODE.JS] Category Scores (Weighted Composites):');
    console.log(`  - Answer Quality (45%):        ${categoryScores.answerQuality} (from Gemini)`);
    console.log(`  - Delivery Confidence (25%):   ${categoryScores.deliveryConfidence} (from ML)`);
    console.log(`  - Communication Clarity (20%): ${categoryScores.communicationClarity} (from ML)`);
    console.log(`  - Non-Verbal Presence (10%):   ${categoryScores.nonVerbalPresence} (from ML)`);
    console.log('\n[NODE.JS] FINAL WEIGHTED SCORE:', finalScore);
    console.log('[NODE.JS] ML Service Used:', mlResult.success ? 'Yes' : 'No (Fallback)');
    console.log('='.repeat(60));

    // ── H. Risk flags ────────────────────────────────────────────
    const riskFlags = detectRiskFlags(mlData, categoryScores, behavioralSignals);

    // ── I. Confidence level ──────────────────────────────────────
    const confidenceLevel = classifyConfidence(finalScore, categoryScores, riskFlags);

    // ── J. Strengths / Weaknesses / Suggestions ──────────────────
    const strengths = generateStrengths(mlData, categoryScores, behavioralSignals);
    const weaknesses = generateWeaknesses(mlData, categoryScores, behavioralSignals);
    const improvementSuggestions = generateSuggestions(mlData, categoryScores, behavioralSignals);

    // ── K. Recruiter summary ─────────────────────────────────────
    const recruiterSummary = generateRecruiterSummary(
        finalScore, categoryScores, confidenceLevel, strengths, weaknesses
    );

    // ── L. Legacy-compatible individual scores ───────────────────
    const answerScore = Math.round(normDirect(avgAnswerScore));

     // ── M. Per-question breakdown ────────────────────────────────
     const perQuestionScores = (perQuestionData || []).map((q, i) => ({
         questionId:    q.questionId,
         answerScore:   q.overallAnswerScore || q.answerScore || 0,
         facialScore:   facialData[i]?.score || facialScore,
         postureScore:  postureData[i]?.score || postureScore,
         voiceScore:    voiceData[i]?.score || voiceScore,
         transcription: q.transcription || '',
         feedback:      q.detailedFeedback || q.feedback || '',
         // ── NEW: Coaching enhancements ──────────────────
         improvements:  q.improvements || parseImprovementsFromFeedback(q.detailedFeedback || q.feedback || ''),
         suggestedAnswer: q.suggestedAnswer || generateSuggestedAnswer(q)
     }));

    // ── N. Category feedback messages (with ML feedback) ─────────
    const feedback = [
        { 
            category: 'answerQuality', 
            score: categoryScores.answerQuality, 
            message: getFeedbackMessage('answerQuality', categoryScores.answerQuality) 
        },
        { 
            category: 'deliveryConfidence', 
            score: categoryScores.deliveryConfidence, 
            message: mlData.voice_feedback?.feedback || getFeedbackMessage('deliveryConfidence', categoryScores.deliveryConfidence),
            mlDetails: {
                voiceFeedback: mlData.voice_feedback,
                facialFeedback: mlData.facial_feedback
            }
        },
        { 
            category: 'communicationClarity', 
            score: categoryScores.communicationClarity, 
            message: mlData.voice_feedback?.feedback || getFeedbackMessage('communicationClarity', categoryScores.communicationClarity),
            mlDetails: {
                voiceFeedback: mlData.voice_feedback
            }
        },
        { 
            category: 'nonVerbalPresence', 
            score: categoryScores.nonVerbalPresence, 
            message: mlData.posture_feedback?.feedback || getFeedbackMessage('nonVerbalPresence', categoryScores.nonVerbalPresence),
            mlDetails: {
                postureFeedback: mlData.posture_feedback,
                facialFeedback: mlData.facial_feedback
            }
        },
        { 
            category: 'overall', 
            score: finalScore, 
            message: mlData.overall_feedback || getFeedbackMessage('overall', finalScore)
        }
    ];

    // ── O. Build final output ────────────────────────────────────
    console.log('\n[NODE.JS] Generating final output...');
    console.log(`[NODE.JS] Confidence Level: ${confidenceLevel}`);
    console.log(`[NODE.JS] Risk Flags: ${riskFlags.length > 0 ? riskFlags.join(', ') : 'None'}`);
    console.log(`[NODE.JS] Strengths: ${strengths.length} identified`);
    console.log(`[NODE.JS] Weaknesses: ${weaknesses.length} identified`);
    console.log('#'.repeat(70));
    console.log('[NODE.JS] SCORE AGGREGATION COMPLETE');
    console.log('#'.repeat(70) + '\n');
    
    return {
        // Legacy fields (backward compatible)
        facialScore,
        postureScore,
        voiceScore,
        answerScore,
        overallScore: finalScore,
        feedback,
        perQuestionScores,

        // New recruiter-grade fields
        finalScore,
        categoryScores,
        confidenceLevel,
        strengths,
        weaknesses,
        riskFlags,
        improvementSuggestions,
        recruiterSummary,

        // ML service metadata
        mlServiceUsed: mlResult.success,
        mlConfidenceLevel: mlData.confidence_level,

        // Diagnostic metadata
        _mlScores: {
            voice: voiceScore,
            facial: facialScore,
            posture: postureScore
        },
        _behavioralSignals: behavioralSignals,
        _mlFeedback: {
            voice: mlData.voice_feedback,
            facial: mlData.facial_feedback,
            posture: mlData.posture_feedback
        }
    };
};

module.exports = { aggregateScores };
