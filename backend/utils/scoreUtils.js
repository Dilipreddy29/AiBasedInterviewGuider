/**
 * @desc    Score calculation controller
 * @module  controllers/scoreController
 * 
 * Provides shared scoring utility functions.
 * The main scoring logic has been moved to scoreAggregator.js.
 */

/**
 * Returns a performance label, tier name, and color class based on score.
 * Uses 5-tier system matching recruiter evaluation standards.
 * 
 * @param {number} score - Score from 0-100
 * @returns {{ label: string, tier: string, color: string }}
 */
const getScoreLabel = (score) => {
    if (score >= 90) return { label: 'Exceptional', tier: 'exceptional', color: 'green' };
    if (score >= 75) return { label: 'Strong', tier: 'strong', color: 'emerald' };
    if (score >= 60) return { label: 'Competent', tier: 'competent', color: 'blue' };
    if (score >= 40) return { label: 'Developing', tier: 'developing', color: 'yellow' };
    return { label: 'Needs Improvement', tier: 'needs_improvement', color: 'red' };
};

module.exports = { getScoreLabel };
