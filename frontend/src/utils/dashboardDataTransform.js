/**
 * Data transformation utilities for converting backend API data
 * into the format expected by dashboard components
 */

/**
 * Transform voice analytics data into chart-ready format
 * @param {Object} voiceAnalytics - Raw voice analytics from API
 * @param {number} questionCount - Total number of questions (default: 5)
 * @returns {Object} Formatted data for BehavioralAnalytics component
 */
export const transformVoiceAnalytics = (voiceAnalytics = {}, questionCount = 5) => {
    // Helper to create question labels
    const createQuestionLabels = (count) => {
        return Array.from({ length: count }, (_, i) => `Q${i + 1}`);
    };

    const labels = createQuestionLabels(questionCount);

    // Transform WPM data (array of numbers → array of {name, value})
    const wpmData = (voiceAnalytics.wordsPerMinute || []).length > 0
        ? voiceAnalytics.wordsPerMinute.map((wpm, idx) => ({
            name: labels[idx] || `Q${idx + 1}`,
            value: Math.round(wpm)
        }))
        : labels.map((name, idx) => ({
            name,
            value: 145 + Math.random() * 20 // Mock: 145-165 WPM
        }));

    // Transform filler words data
    const fillerWordsData = (voiceAnalytics.fillerWordCount || []).length > 0
        ? voiceAnalytics.fillerWordCount.map((count, idx) => ({
            name: labels[idx] || `Q${idx + 1}`,
            value: Math.round(count)
        }))
        : labels.map((name, idx) => ({
            name,
            value: Math.max(1, 8 - idx * 1.5) // Mock: decreasing trend
        }));

    // Transform pause timing data
    const pauseTimingData = (voiceAnalytics.pauseTiming || []).length > 0
        ? voiceAnalytics.pauseTiming.map((timing, idx) => ({
            name: labels[idx] || `Q${idx + 1}`,
            value: parseFloat(timing.toFixed(1))
        }))
        : labels.map((name, idx) => ({
            name,
            value: parseFloat((0.8 + Math.random() * 0.8).toFixed(1)) // Mock: 0.8-1.6s
        }));

    // Transform pitch variation data
    const pitchVariationData = (voiceAnalytics.pitchVariation || []).length > 0
        ? voiceAnalytics.pitchVariation.map((pitch, idx) => ({
            name: labels[idx] || `Q${idx + 1}`,
            value: Math.round(pitch)
        }))
        : labels.map((name, idx) => ({
            name,
            value: 65 + Math.random() * 20 // Mock: 65-85 Hz
        }));

    // Transform confidence trend (from per-question scores)
    const perQuestionScores = voiceAnalytics.perQuestionScores || [];
    const confidenceTrendData = perQuestionScores.length > 0
        ? perQuestionScores.map((item, idx) => ({
            name: labels[idx] || `Q${idx + 1}`,
            value: Math.round(item.score || item)
        }))
        : labels.map((name, idx) => ({
            name,
            value: 65 + idx * 2 + Math.random() * 10 // Mock: improving trend
        }));

    return {
        wpmData,
        fillerWordsData,
        pauseTimingData,
        pitchVariationData,
        confidenceTrendData
    };
};

/**
 * Get performance level based on score
 * @param {number} score - Score 0-100
 * @returns {string} Performance tier
 */
export const getPerformanceLevel = (score) => {
    if (score >= 90) return 'Exceptional';
    if (score >= 75) return 'Strong';
    if (score >= 60) return 'Competent';
    if (score >= 40) return 'Developing';
    return 'Needs Improvement';
};

/**
 * Calculate target score based on current score
 * @param {number} currentScore - Current score 0-100
 * @returns {number} Recommended target score
 */
export const calculateTargetScore = (currentScore) => {
    if (currentScore >= 85) return Math.min(currentScore + 5, 100);
    if (currentScore >= 75) return Math.min(currentScore + 10, 95);
    if (currentScore >= 60) return Math.min(currentScore + 15, 95);
    return Math.min(currentScore + 20, 90);
};

/**
 * Generate action plan based on category and current score
 * @param {string} category - Category key
 * @param {number} score - Current score
 * @returns {Array} 4-step action plan
 */
export const getActionPlan = (category, score = 0) => {
    const plans = {
        answerQuality: [
            {
                step: 1,
                title: 'Use the STAR method',
                desc: 'Structure answers: Situation → Task → Action → Result'
            },
            {
                step: 2,
                title: 'Add specific metrics',
                desc: 'Quantify impact: "Increased efficiency by 35%" instead of "improved"'
            },
            {
                step: 3,
                title: 'Practice 3 key stories',
                desc: 'Prepare detailed 2-min responses about your top achievements'
            },
            {
                step: 4,
                title: 'Record yourself',
                desc: 'Practice once daily for 5 days, review and refine'
            }
        ],
        deliveryConfidence: [
            {
                step: 1,
                title: 'Eliminate filler words',
                desc: 'Practice pausing instead of saying "um", "uh", "like"'
            },
            {
                step: 2,
                title: 'Control your pace',
                desc: 'Aim for 120-150 words per minute - slower = more authoritative'
            },
            {
                step: 3,
                title: 'Breathe deliberately',
                desc: 'Take deep breaths between thoughts to reset'
            },
            {
                step: 4,
                title: 'Mock interviews',
                desc: 'Do 2 practice interviews with a friend or mentor'
            }
        ],
        communicationClarity: [
            {
                step: 1,
                title: 'Simplify your language',
                desc: 'Avoid jargon - explain technical terms to 5-year-olds'
            },
            {
                step: 2,
                title: 'Use signposting phrases',
                desc: 'Start with "There are 3 key points...", "First...", "In summary..."'
            },
            {
                step: 3,
                title: 'Practice active listening',
                desc: 'Listen carefully to questions and ask clarifying questions'
            },
            {
                step: 4,
                title: 'Record and review',
                desc: 'Listen back to identify unclear sections, re-record'
            }
        ],
        nonVerbalPresence: [
            {
                step: 1,
                title: 'Eye contact practice',
                desc: 'Look directly at camera/interviewer 70% of the time'
            },
            {
                step: 2,
                title: 'Posture check',
                desc: 'Sit forward, shoulders back, avoid crossing arms'
            },
            {
                step: 3,
                title: 'Facial expressions',
                desc: 'Smile naturally, nod to show engagement'
            },
            {
                step: 4,
                title: 'Video mock interview',
                desc: 'Record yourself to catch body language issues'
            }
        ]
    };

    return plans[category] || plans.answerQuality;
};

/**
 * Get recruiter insight tip for a metric
 * @param {string} metricKey - Metric key
 * @returns {string} Recruiter insight tip
 */
export const getMetricTip = (metricKey) => {
    const tips = {
        answerQuality: 'Recruiters remember specific numbers 3x more often - quantify your impact',
        deliveryConfidence: 'Speak with authority and avoid filler words like "um" and "uh"',
        communicationClarity: 'Pause between thoughts - silence is confidence',
        nonVerbalPresence: 'Maintain eye contact and sit forward slightly to show engagement',
        facial: 'Show genuine expressions - smiling increases likability by 23% in interviews',
        posture: 'Straight posture signals confidence; avoid slouching',
        voice: 'Vary your pitch and pace to maintain engagement'
    };

    return tips[metricKey] || 'Focus on this area to improve your interview performance';
};

/**
 * Calculate impact points for improvement priority
 * @param {number} score - Current score
 * @returns {number} Potential impact points
 */
export const calculateImpact = (score) => {
    if (score < 60) return 12;
    if (score < 75) return 8;
    return 4;
};

/**
 * Get time estimate for improvement
 * @param {number} score - Current score
 * @returns {string} Time estimate
 */
export const getTimeEstimate = (score) => {
    if (score < 60) return '1-2 weeks';
    if (score < 75) return '1 week';
    return '3-5 days';
};

/**
 * Get difficulty level for improvement
 * @param {number} score - Current score
 * @returns {string} Difficulty level
 */
export const getDifficulty = (score) => {
    if (score < 60) return 'Medium';
    if (score < 75) return 'Low';
    return 'Very Low';
};

/**
 * Transform all dashboard data from API response
 * @param {Object} result - Full result object from API
 * @returns {Object} Transformed data for dashboard
 */
export const transformDashboardData = (result) => {
    if (!result || !result.scoreId) {
        return null;
    }

    const scoreId = result.scoreId;
    const score = scoreId.overallScore || scoreId.finalScore || 0;
    const categoryScores = scoreId.categoryScores || {};
    const mlScores = scoreId.mlScores || {};
    const voiceAnalytics = scoreId.voiceAnalytics || {};
    const perQuestionScores = scoreId.perQuestionScores || [];

    // Transform voice analytics data
    const analyticsData = transformVoiceAnalytics(voiceAnalytics, perQuestionScores.length || 5);

    return {
        // Hero Card data
        heroCard: {
            score,
            performanceLevel: getPerformanceLevel(score),
            targetScore: calculateTargetScore(score),
            categoryScores,
            maxScore: 100
        },
        
        // Coaching Insight data
        coachingInsight: {
            score,
            performanceLevel: getPerformanceLevel(score),
            categoryScores
        },
        
        // Score Breakdown data
        scoreBreakdown: {
            categoryScores,
            mlScores
        },
        
        // Behavioral Analytics data
        behavioralAnalytics: {
            data: analyticsData
        },
        
        // Priority Roadmap data
        priorityRoadmap: {
            categoryScores,
            targetScore: calculateTargetScore(score)
        },
        
        // Metadata
        metadata: {
            overallScore: score,
            interviewType: result.interviewId?.type || 'Interview',
            timestamp: result.createdAt || new Date().toISOString()
        }
    };
};

export default {
    transformVoiceAnalytics,
    getPerformanceLevel,
    calculateTargetScore,
    getActionPlan,
    getMetricTip,
    calculateImpact,
    getTimeEstimate,
    getDifficulty,
    transformDashboardData
};
