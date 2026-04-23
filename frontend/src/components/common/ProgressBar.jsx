import { motion } from 'framer-motion';

/**
 * ProgressBar Component
 * Animated progress bar with color coding and label
 */
const ProgressBar = ({ 
    percentage = 0, 
    label, 
    showPercentage = true,
    height = 'md',
    animated = true 
}) => {
    const getColorClass = () => {
        if (percentage >= 80) return 'bg-green-500';
        if (percentage >= 60) return 'bg-blue-500';
        if (percentage >= 40) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    const heightClasses = {
        sm: 'h-1',
        md: 'h-2',
        lg: 'h-3',
        xl: 'h-4'
    };

    const containerHeightClasses = {
        sm: 'h-1',
        md: 'h-2',
        lg: 'h-3',
        xl: 'h-4'
    };

    return (
        <div className="space-y-1.5">
            {(label || showPercentage) && (
                <div className="flex items-center justify-between text-sm">
                    {label && <span className="text-gray-300 font-medium">{label}</span>}
                    {showPercentage && <span className="text-gray-400">{Math.round(percentage)}%</span>}
                </div>
            )}
            <div className={`w-full bg-white/10 rounded-full overflow-hidden ${containerHeightClasses[height]}`}>
                <motion.div
                    initial={animated ? { width: 0 } : { width: `${percentage}%` }}
                    animate={{ width: `${percentage}%` }}
                    transition={animated ? { duration: 0.8, ease: 'easeOut' } : { duration: 0 }}
                    className={`h-full rounded-full ${getColorClass()} shadow-lg shadow-current/50`}
                />
            </div>
        </div>
    );
};

export default ProgressBar;
