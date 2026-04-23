import { motion } from 'framer-motion';
import Badge from '../common/Badge';

/**
 * HeroCard Component
 * Premium hero section with circular progress, performance tier, and key strengths/weaknesses
 * This is the emotional entry point - first thing users see
 */
const HeroCard = ({ 
    score = 72, 
    performanceLevel = 'Strong',
    maxScore = 100,
    targetScore = 91,
    categoryScores = {},
    topStrengths = [],
    topWeaknesses = []
}) => {
    // Get color scheme based on score
    const getPerformanceColor = () => {
        if (score >= 90) return { 
            primary: '#10b981', // emerald
            secondary: '#059669',
            bg: 'from-emerald-500/20 via-green-500/15 to-transparent'
        };
        if (score >= 75) return { 
            primary: '#3b82f6', // blue
            secondary: '#1d4ed8',
            bg: 'from-blue-500/20 via-cyan-500/15 to-transparent'
        };
        if (score >= 60) return { 
            primary: '#f59e0b', // amber
            secondary: '#d97706',
            bg: 'from-amber-500/20 via-orange-500/15 to-transparent'
        };
        return { 
            primary: '#ef4444', // red
            secondary: '#dc2626',
            bg: 'from-red-500/20 via-rose-500/15 to-transparent'
        };
    };

    const colors = getPerformanceColor();
    const scorePercentage = (score / maxScore) * 100;
    const potentialGain = targetScore - score;

    // Get top 3 strengths (sorted by score)
    const strengths = Object.entries(categoryScores || {})
        .map(([key, val]) => ({ key, score: val }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

    // Get top 3 weaknesses (sorted by score ascending)
    const weaknesses = Object.entries(categoryScores || {})
        .map(([key, val]) => ({ key, score: val }))
        .sort((a, b) => a.score - b.score)
        .slice(0, 3);

    const getCategoryName = (category) => {
        const names = {
            answerQuality: 'Answer Quality',
            deliveryConfidence: 'Delivery Confidence',
            communicationClarity: 'Communication Clarity',
            nonVerbalPresence: 'Non-Verbal Presence'
        };
        return names[category] || category;
    };

    const getCategoryIcon = (category) => {
        const icons = {
            answerQuality: '📝',
            deliveryConfidence: '💪',
            communicationClarity: '🎤',
            nonVerbalPresence: '🧍'
        };
        return icons[category] || '⭐';
    };

    // SVG Circular Progress
    const CircularProgress = ({ percentage, size = 200, strokeWidth = 8, color }) => {
        const radius = (size - strokeWidth) / 2;
        const circumference = radius * 2 * Math.PI;
        const strokeDashoffset = circumference - (percentage / 100) * circumference;

        return (
            <svg width={size} height={size} className="transform -rotate-90">
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth={strokeWidth}
                />
                <motion.circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                    strokeLinecap="round"
                />
            </svg>
        );
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className={`glass-card border border-white/10 rounded-3xl p-8 mb-8 bg-gradient-to-br ${colors.bg} overflow-hidden relative`}
        >
            {/* Decorative gradient blob */}
            <div className="absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl opacity-10 pointer-events-none"
                 style={{ background: colors.primary }}
            />

            <div className="relative space-y-8">
                {/* Main Score Section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
                    {/* Circular Progress */}
                    <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.2, duration: 0.5 }}
                        className="flex flex-col items-center justify-center"
                    >
                        <div className="relative w-56 h-56 flex items-center justify-center">
                            <CircularProgress 
                                percentage={scorePercentage} 
                                size={200} 
                                strokeWidth={8}
                                color={colors.primary}
                            />
                            <div className="absolute text-center">
                                <div className="text-5xl font-bold" style={{ color: colors.primary }}>
                                    {Math.round(score)}
                                </div>
                                <div className="text-sm text-gray-400 mt-1">/ {maxScore}</div>
                            </div>
                        </div>
                        
                        {/* Performance Level Badge */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 }}
                            className="mt-6"
                        >
                            <Badge 
                                type="tier" 
                                value={performanceLevel} 
                                label={performanceLevel}
                                size="lg"
                            />
                        </motion.div>
                    </motion.div>

                    {/* Middle Section: Summary Text */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 }}
                        className="md:col-span-1 space-y-4"
                    >
                        <div>
                            <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Your Performance</p>
                            <h2 className="text-3xl font-bold text-white mt-2">
                                Solid Foundation
                            </h2>
                            <p className="text-gray-300 mt-3 leading-relaxed">
                                You're performing well across most areas. With targeted improvements on your weakest areas, you can reach{' '}
                                <span className="font-semibold" style={{ color: colors.primary }}>
                                    {targetScore}/100 (Top 25%)
                                </span>
                                .
                            </p>
                        </div>

                        {/* Potential Gain Card */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.4 }}
                            className="p-4 rounded-lg bg-white/5 border border-white/10 space-y-2"
                        >
                            <p className="text-xs text-gray-400 uppercase tracking-wider">Potential Growth</p>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl font-bold text-white">{potentialGain}</span>
                                <span className="text-gray-400">point gain</span>
                            </div>
                            <p className="text-xs text-gray-400">
                                Focus on {weaknesses[0] ? getCategoryName(weaknesses[0].key) : 'improvements'} to unlock quick wins
                            </p>
                        </motion.div>
                    </motion.div>

                    {/* Right Section: Strengths & Weaknesses */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.35 }}
                        className="md:col-span-1 space-y-6"
                    >
                        {/* Top Strengths */}
                        <div>
                            <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-3 flex items-center gap-2">
                                <span>🏆</span>
                                <span>Top Strengths</span>
                            </p>
                            <div className="space-y-2">
                                {strengths.map((s, idx) => (
                                    <motion.div
                                        key={s.key}
                                        initial={{ opacity: 0, x: 10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.4 + idx * 0.05 }}
                                        className="flex items-center justify-between p-2.5 rounded-lg bg-green-500/10 border border-green-500/20"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span>{getCategoryIcon(s.key)}</span>
                                            <span className="text-sm font-medium text-green-300">
                                                {getCategoryName(s.key)}
                                            </span>
                                        </div>
                                        <span className="text-sm font-bold text-green-400">{s.score}/100</span>
                                    </motion.div>
                                ))}
                            </div>
                        </div>

                        {/* Areas to Improve */}
                        <div>
                            <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-3 flex items-center gap-2">
                                <span>⚡</span>
                                <span>Focus Areas</span>
                            </p>
                            <div className="space-y-2">
                                {weaknesses.map((w, idx) => (
                                    <motion.div
                                        key={w.key}
                                        initial={{ opacity: 0, x: 10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.45 + idx * 0.05 }}
                                        className="flex items-center justify-between p-2.5 rounded-lg bg-yellow-500/10 border border-yellow-500/20"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span>{getCategoryIcon(w.key)}</span>
                                            <span className="text-sm font-medium text-yellow-300">
                                                {getCategoryName(w.key)}
                                            </span>
                                        </div>
                                        <span className="text-sm font-bold text-yellow-400">{w.score}/100</span>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Bottom CTA */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="pt-6 border-t border-white/10 text-center"
                >
                    <p className="text-sm text-gray-400">
                        👉 Scroll down to see your personalized improvement roadmap
                    </p>
                </motion.div>
            </div>
        </motion.div>
    );
};

export default HeroCard;
