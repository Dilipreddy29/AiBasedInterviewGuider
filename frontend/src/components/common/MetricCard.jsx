import { motion } from 'framer-motion';
import ProgressBar from './ProgressBar';

/**
 * MetricCard Component
 * Displays a single metric with score, description, and inline tip
 */
const MetricCard = ({ 
    icon, 
    label, 
    score, 
    maxScore = 100,
    description, 
    tip,
    showProgress = true 
}) => {
    const getScoreColor = () => {
        if (score >= 80) return 'text-green-400';
        if (score >= 60) return 'text-blue-400';
        if (score >= 40) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getCardBg = () => {
        if (score >= 80) return 'bg-green-500/5 border-green-500/20 hover:bg-green-500/10';
        if (score >= 60) return 'bg-blue-500/5 border-blue-500/20 hover:bg-blue-500/10';
        if (score >= 40) return 'bg-yellow-500/5 border-yellow-500/20 hover:bg-yellow-500/10';
        return 'bg-red-500/5 border-red-500/20 hover:bg-red-500/10';
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.02 }}
            transition={{ duration: 0.3 }}
            className={`glass-card border rounded-2xl p-5 space-y-4 transition-all ${getCardBg()}`}
        >
            {/* Header: Icon and Score */}
            <div className="flex items-start justify-between">
                <span className="text-4xl">{icon}</span>
                <div className="text-right">
                    <div className={`text-3xl font-bold ${getScoreColor()}`}>
                        {Math.round(score)}
                    </div>
                    <div className="text-xs text-gray-400">/ {maxScore}</div>
                </div>
            </div>

            {/* Label and Description */}
            <div>
                <h3 className="font-semibold text-white text-base">{label}</h3>
                {description && <p className="text-sm text-gray-400 mt-1">{description}</p>}
            </div>

            {/* Progress Bar */}
            {showProgress && (
                <ProgressBar 
                    percentage={(score / maxScore) * 100} 
                    height="md"
                    animated={true}
                />
            )}

            {/* Inline Tip */}
            {tip && (
                <div className="pt-2 border-t border-white/10">
                    <p className="text-xs text-blue-300 flex items-start gap-2">
                        <span className="text-sm mt-0.5">💡</span>
                        <span>{tip}</span>
                    </p>
                </div>
            )}
        </motion.div>
    );
};

export default MetricCard;
