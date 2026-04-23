import { motion } from 'framer-motion';
import PriorityBadge from './PriorityBadge';

const OverallScoreCard = ({ score, performanceLevel, confidenceLevel, categoryScores, topPriorities = [] }) => {
    // Get strongest category
    const getCategoryIcon = (category) => {
        const icons = {
            answerQuality: '📝',
            deliveryConfidence: '💪',
            communicationClarity: '🎤',
            nonVerbalPresence: '🧍'
        };
        return icons[category] || '⭐';
    };

    const getCategoryName = (category) => {
        const names = {
            answerQuality: 'Answer Quality',
            deliveryConfidence: 'Delivery Confidence',
            communicationClarity: 'Communication Clarity',
            nonVerbalPresence: 'Non-Verbal Presence'
        };
        return names[category] || category;
    };

    // Determine strongest category
    const strongest = Object.entries(categoryScores || {})
        .sort(([, a], [, b]) => b - a)[0];

    // Get performance level color
    const getPerformanceColor = () => {
        if (score >= 90) return 'text-emerald-300';
        if (score >= 75) return 'text-green-400';
        if (score >= 60) return 'text-blue-400';
        if (score >= 40) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getPerformanceBg = () => {
        if (score >= 90) return 'from-emerald-500/10 to-green-500/10 border-emerald-500/30';
        if (score >= 75) return 'from-green-500/10 to-emerald-500/10 border-green-500/30';
        if (score >= 60) return 'from-blue-500/10 to-cyan-500/10 border-blue-500/30';
        if (score >= 40) return 'from-yellow-500/10 to-amber-500/10 border-yellow-500/30';
        return 'from-red-500/10 to-rose-500/10 border-red-500/30';
    };

    const getConfidenceColor = () => {
        if (confidenceLevel === 'High') return 'bg-green-500/20 border-green-500/40 text-green-400';
        if (confidenceLevel === 'Medium') return 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400';
        return 'bg-red-500/20 border-red-500/40 text-red-400';
    };

    const confidenceIcons = {
        'High': '🟢',
        'Medium': '🟡',
        'Low': '🔴'
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className={`glass-card p-8 mb-8 bg-gradient-to-r ${getPerformanceBg()}`}
        >
            <div className="space-y-6">
                {/* Header with Confidence Badge */}
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-sm text-gray-400 uppercase tracking-wider font-semibold">Your Performance</p>
                        <h2 className={`text-5xl font-bold mt-2 ${getPerformanceColor()}`}>{score}</h2>
                        <p className={`text-lg font-semibold mt-1 ${getPerformanceColor()}`}>{performanceLevel}</p>
                    </div>
                    
                    {confidenceLevel && (
                        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border ${getConfidenceColor()}`}>
                            <span>{confidenceIcons[confidenceLevel]}</span>
                            <span className="font-semibold text-sm">{confidenceLevel} Confidence</span>
                        </div>
                    )}
                </div>

                {/* Strongest Skill */}
                {strongest && (
                    <div className="pt-4 border-t border-white/10">
                        <p className="text-xs text-gray-400 uppercase tracking-wider">Your Strongest Skill</p>
                        <p className="text-lg font-semibold text-green-400 mt-1">
                            {getCategoryIcon(strongest[0])} {getCategoryName(strongest[0])} ({strongest[1]}/100)
                        </p>
                    </div>
                )}

                {/* Top 3 Priorities */}
                {topPriorities.length > 0 && (
                    <div className="pt-4 border-t border-white/10">
                        <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">🎯 Top Priorities to Improve</p>
                        <div className="space-y-2">
                            {topPriorities.slice(0, 3).map((p, idx) => (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: idx * 0.1 }}
                                    className="flex items-start gap-3 p-3 rounded-lg bg-white/5 border border-white/10"
                                >
                                    <PriorityBadge priority={p.priority || 'medium'} />
                                    <div className="flex-1">
                                        <p className="text-sm font-semibold text-white">{p.title || p.issue}</p>
                                        {p.category && (
                                            <p className="text-xs text-gray-400 mt-1">
                                                Impact: {getCategoryName(p.category)}
                                            </p>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default OverallScoreCard;
