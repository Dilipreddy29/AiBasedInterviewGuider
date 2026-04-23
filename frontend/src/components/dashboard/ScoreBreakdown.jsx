import { motion } from 'framer-motion';
import MetricCard from '../common/MetricCard';

/**
 * ScoreBreakdown Component
 * Displays all individual metric scores with tips and color coding
 * Shows: Answer Quality, Communication Clarity, Delivery Confidence, Non-Verbal Presence
 */
const ScoreBreakdown = ({ categoryScores = {}, mlScores = {} }) => {
    // Define metric tips based on recruiter insights
    const metricTips = {
        answerQuality: 'Recruiters remember specific numbers 3x more often - quantify your impact',
        deliveryConfidence: 'Speak with authority and avoid filler words like "um" and "uh"',
        communicationClarity: 'Pause between thoughts - silence is confidence',
        nonVerbalPresence: 'Maintain eye contact and sit forward slightly to show engagement'
    };

    const metricDescriptions = {
        answerQuality: 'Content relevance, depth, and structured responses',
        deliveryConfidence: 'Vocal tone, pace, and confidence level',
        communicationClarity: 'Speech clarity, articulation, and understanding',
        nonVerbalPresence: 'Eye contact, posture, and engagement signals'
    };

    const metricIcons = {
        answerQuality: '📝',
        deliveryConfidence: '💪',
        communicationClarity: '🎤',
        nonVerbalPresence: '🧍'
    };

    // Individual ML model scores
    const facialScore = mlScores?.facial || 0;
    const postureScore = mlScores?.posture || 0;
    const voiceScore = mlScores?.voice || 0;

    const mlMetricTips = {
        facial: 'Show genuine expressions - smiling increases likability by 23% in interviews',
        posture: 'Straight posture signals confidence; avoid slouching',
        voice: 'Vary your pitch and pace to maintain engagement'
    };

    const mlMetricDescriptions = {
        facial: 'Emotional expression and engagement level',
        posture: 'Body alignment and confidence signals',
        voice: 'Vocal quality, pace, and articulation'
    };

    const mlMetricIcons = {
        facial: '😊',
        posture: '🧍',
        voice: '🎙️'
    };

    // Category metrics (primary)
    const categoryMetrics = [
        {
            key: 'answerQuality',
            label: 'Answer Quality',
            score: categoryScores.answerQuality || 0,
            icon: metricIcons.answerQuality,
            description: metricDescriptions.answerQuality,
            tip: metricTips.answerQuality
        },
        {
            key: 'communicationClarity',
            label: 'Communication Clarity',
            score: categoryScores.communicationClarity || 0,
            icon: metricIcons.communicationClarity,
            description: metricDescriptions.communicationClarity,
            tip: metricTips.communicationClarity
        },
        {
            key: 'deliveryConfidence',
            label: 'Delivery Confidence',
            score: categoryScores.deliveryConfidence || 0,
            icon: metricIcons.deliveryConfidence,
            description: metricDescriptions.deliveryConfidence,
            tip: metricTips.deliveryConfidence
        },
        {
            key: 'nonVerbalPresence',
            label: 'Non-Verbal Presence',
            score: categoryScores.nonVerbalPresence || 0,
            icon: metricIcons.nonVerbalPresence,
            description: metricDescriptions.nonVerbalPresence,
            tip: metricTips.nonVerbalPresence
        }
    ];

    // ML model metrics (secondary)
    const mlMetrics = [
        {
            key: 'facial',
            label: 'Facial Expression',
            score: facialScore,
            icon: mlMetricIcons.facial,
            description: mlMetricDescriptions.facial,
            tip: mlMetricTips.facial
        },
        {
            key: 'posture',
            label: 'Posture & Alignment',
            score: postureScore,
            icon: mlMetricIcons.posture,
            description: mlMetricDescriptions.posture,
            tip: mlMetricTips.posture
        },
        {
            key: 'voice',
            label: 'Voice Analytics',
            score: voiceScore,
            icon: mlMetricIcons.voice,
            description: mlMetricDescriptions.voice,
            tip: mlMetricTips.voice
        }
    ];

    const hasMLData = facialScore > 0 || postureScore > 0 || voiceScore > 0;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-8 space-y-8"
        >
            {/* Category Scores Section */}
            <div>
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-white mb-2">Score Breakdown</h2>
                    <p className="text-sm text-gray-400">4 Key Interview Competencies</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {categoryMetrics.map((metric, idx) => (
                        <motion.div
                            key={metric.key}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.4 + idx * 0.05 }}
                        >
                            <MetricCard
                                icon={metric.icon}
                                label={metric.label}
                                score={metric.score}
                                maxScore={100}
                                description={metric.description}
                                tip={metric.tip}
                                showProgress={true}
                            />
                        </motion.div>
                    ))}
                </div>
            </div>

            {/* ML Model Scores Section (if available) */}
            {hasMLData && (
                <div>
                    <div className="mb-6">
                        <h2 className="text-2xl font-bold text-white mb-2">AI Model Insights</h2>
                        <p className="text-sm text-gray-400">Detailed Analysis from Facial, Posture & Voice Models</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {mlMetrics.map((metric, idx) => (
                            <motion.div
                                key={metric.key}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.5 + idx * 0.05 }}
                            >
                                <MetricCard
                                    icon={metric.icon}
                                    label={metric.label}
                                    score={metric.score}
                                    maxScore={100}
                                    description={metric.description}
                                    tip={metric.tip}
                                    showProgress={true}
                                />
                            </motion.div>
                        ))}
                    </div>
                </div>
            )}

            {/* Legend/Explanation */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-white/10"
            >
                <div className="flex items-start gap-3 p-3 rounded-lg bg-white/5">
                    <span className="text-2xl">🟢</span>
                    <div>
                        <p className="text-sm font-semibold text-green-300">80+</p>
                        <p className="text-xs text-gray-400">Excellent - Strong skill demonstrated</p>
                    </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-white/5">
                    <span className="text-2xl">🟡</span>
                    <div>
                        <p className="text-sm font-semibold text-yellow-300">60-79</p>
                        <p className="text-xs text-gray-400">Good - Room for improvement</p>
                    </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-white/5">
                    <span className="text-2xl">🔴</span>
                    <div>
                        <p className="text-sm font-semibold text-red-300">Below 60</p>
                        <p className="text-xs text-gray-400">Needs work - Priority focus area</p>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
};

export default ScoreBreakdown;
