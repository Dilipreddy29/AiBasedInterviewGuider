import { motion } from 'framer-motion';

const ScoreCard = ({ icon, label, score, delay = 0 }) => {
    const getScoreColor = (s) => {
        if (s >= 90) return { bg: 'from-emerald-500/20 to-green-500/20', text: 'text-emerald-300', border: 'border-emerald-500/30', label: 'Exceptional' };
        if (s >= 75) return { bg: 'from-green-500/20 to-emerald-500/20', text: 'text-green-400', border: 'border-green-500/30', label: 'Strong' };
        if (s >= 60) return { bg: 'from-blue-500/20 to-cyan-500/20', text: 'text-blue-400', border: 'border-blue-500/30', label: 'Competent' };
        if (s >= 40) return { bg: 'from-yellow-500/20 to-amber-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30', label: 'Developing' };
        return { bg: 'from-red-500/20 to-rose-500/20', text: 'text-red-400', border: 'border-red-500/30', label: 'Needs Work' };
    };

    const colors = getScoreColor(score);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay }}
            className={`glass-card p-6 bg-gradient-to-br ${colors.bg} border ${colors.border}`}
        >
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <span className="text-3xl">{icon}</span>
                    <div>
                        <h3 className="text-white font-semibold">{label}</h3>
                        <span className={`text-xs font-medium ${colors.text}`}>{colors.label}</span>
                    </div>
                </div>
                <div className={`text-3xl font-bold ${colors.text}`}>{score}</div>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-white/10 rounded-full h-2.5 overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${score}%` }}
                    transition={{ duration: 1.5, delay: delay + 0.3, ease: 'easeOut' }}
                    className={`h-full rounded-full bg-gradient-to-r ${score >= 80 ? 'from-green-500 to-emerald-400' :
                            score >= 60 ? 'from-blue-500 to-cyan-400' :
                                score >= 40 ? 'from-yellow-500 to-amber-400' :
                                    'from-red-500 to-rose-400'
                        }`}
                />
            </div>
            <div className="flex justify-between mt-1">
                <span className="text-xs text-gray-500">0</span>
                <span className="text-xs text-gray-500">100</span>
            </div>
        </motion.div>
    );
};

export default ScoreCard;
