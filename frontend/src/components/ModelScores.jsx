import { motion } from 'framer-motion';

/**
 * ModelScores Component
 * Displays individual ML model scoring breakdown:
 * - Facial Expression Score (from FaceAPI analysis)
 * - Posture Score (from pose detection)
 * - Voice Metrics Score (from audio analysis)
 * - Answer Quality Score (from Gemini LLM)
 */
const ModelScores = ({ score = {} }) => {
    // Extract individual scores from the result object
    const facialScore = score?.mlScores?.facial || 0;
    const postureScore = score?.mlScores?.posture || 0;
    const voiceScore = score?.mlScores?.voice || 0;
    const answerQualityScore = score?.answerQualityScore || score?.overallAnswerScore || 0;
    
    // If no individual scores available, don't render
    if (!facialScore && !postureScore && !voiceScore && !answerQualityScore) {
        return null;
    }

    const getScoreColor = (s) => {
        if (s >= 80) return 'text-green-400';
        if (s >= 60) return 'text-blue-400';
        if (s >= 40) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getScoreBg = (s) => {
        if (s >= 80) return 'bg-green-500/10 border-green-500/30';
        if (s >= 60) return 'bg-blue-500/10 border-blue-500/30';
        if (s >= 40) return 'bg-yellow-500/10 border-yellow-500/30';
        return 'bg-red-500/10 border-red-500/30';
    };

    const getPerformanceLabel = (s) => {
        if (s >= 80) return 'Excellent';
        if (s >= 60) return 'Good';
        if (s >= 40) return 'Fair';
        return 'Needs Work';
    };

    const scoreItems = [
        {
            icon: '😊',
            label: 'Facial Expression',
            score: facialScore,
            description: 'Engagement & Emotional Expression'
        },
        {
            icon: '🧍',
            label: 'Posture & Body Language',
            score: postureScore,
            description: 'Alignment, Confidence & Presence'
        },
        {
            icon: '🎤',
            label: 'Voice Delivery',
            score: voiceScore,
            description: 'Pace, Clarity & Articulation'
        },
        {
            icon: '💡',
            label: 'Answer Quality',
            score: answerQualityScore,
            description: 'Content & Relevance'
        }
    ];

    return (
        <div className="mb-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
            >
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-white mb-2">Performance Breakdown</h2>
                    <p className="text-sm text-gray-400">Individual AI Model Scores</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {scoreItems.map((item, idx) => (
                        <motion.div
                            key={item.label}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.3 + idx * 0.05 }}
                            className={`glass-card border p-5 rounded-2xl ${getScoreBg(item.score)}`}
                        >
                            <div className="flex items-start justify-between mb-3">
                                <span className="text-3xl">{item.icon}</span>
                                <span className={`text-2xl font-bold ${getScoreColor(item.score)}`}>
                                    {item.score > 0 ? `${Math.round(item.score)}` : '--'}/100
                                </span>
                            </div>
                            
                            <h3 className="text-sm font-semibold text-white mb-1">{item.label}</h3>
                            <p className="text-xs text-gray-400 mb-3">{item.description}</p>
                            
                            {item.score > 0 && (
                                <div className="flex items-center gap-2">
                                    <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${item.score}%` }}
                                            transition={{ duration: 0.8, delay: 0.5 + idx * 0.05 }}
                                            className={`h-full ${
                                                item.score >= 80
                                                    ? 'bg-green-500'
                                                    : item.score >= 60
                                                    ? 'bg-blue-500'
                                                    : item.score >= 40
                                                    ? 'bg-yellow-500'
                                                    : 'bg-red-500'
                                            }`}
                                        />
                                    </div>
                                    <span className="text-xs font-semibold text-gray-400">
                                        {getPerformanceLabel(item.score)}
                                    </span>
                                </div>
                            )}
                        </motion.div>
                    ))}
                </div>
            </motion.div>
        </div>
    );
};

export default ModelScores;
