import { motion } from 'framer-motion';

const CategoryScoreSummary = ({ categoryScores = {}, cats = {} }) => {
    const categories = [
        { key: 'answerQuality', label: 'Answer Quality', icon: '📝' },
        { key: 'deliveryConfidence', label: 'Delivery Confidence', icon: '💪' },
        { key: 'communicationClarity', label: 'Communication Clarity', icon: '🎤' },
        { key: 'nonVerbalPresence', label: 'Non-Verbal Presence', icon: '🧍' }
    ];

    const getScoreColor = (score) => {
        if (score >= 80) return 'text-green-400';
        if (score >= 60) return 'text-blue-400';
        if (score >= 40) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getScoreBg = (score) => {
        if (score >= 80) return 'bg-green-500/10 border-green-500/30';
        if (score >= 60) return 'bg-blue-500/10 border-blue-500/30';
        if (score >= 40) return 'bg-yellow-500/10 border-yellow-500/30';
        return 'bg-red-500/10 border-red-500/30';
    };

    // Progress indicator (5 dots)
    const renderProgressDots = (score) => {
        const filled = Math.round(score / 20);
        return (
            <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                    <div
                        key={i}
                        className={`w-2 h-2 rounded-full ${
                            i < filled ? getScoreColor(score).replace('text-', 'bg-') : 'bg-white/20'
                        }`}
                    />
                ))}
            </div>
        );
    };

    const mergedCats = { ...categoryScores, ...cats };

    return (
        <div className="mb-8">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Performance Breakdown</h2>
                <p className="text-sm text-gray-400">How you performed across 4 key categories</p>
            </div>

            <div className="space-y-3">
                {categories.map((cat, idx) => {
                    const score = mergedCats[cat.key] || 0;
                    return (
                        <motion.div
                            key={cat.key}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className={`glass-card p-4 border ${getScoreBg(score)} flex items-center justify-between`}
                        >
                            <div className="flex items-center gap-4 flex-1">
                                <span className="text-2xl">{cat.icon}</span>
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-gray-300">{cat.label}</p>
                                    <div className="mt-2">
                                        {renderProgressDots(score)}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="text-right">
                                    <span className={`text-2xl font-bold ${getScoreColor(score)}`}>
                                        {score}
                                    </span>
                                    <p className="text-xs text-gray-400">/ 100</p>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
};

export default CategoryScoreSummary;
