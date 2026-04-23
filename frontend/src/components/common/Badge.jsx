import { motion } from 'framer-motion';

/**
 * Badge Component
 * Displays status badges with color coding
 * Types: tier (performance level), status (for individual metrics)
 */
const Badge = ({ type = 'status', value, label, size = 'md' }) => {
    // Tier badge configuration
    const tierConfig = {
        'Exceptional': { emoji: '🟣', color: 'from-purple-500/20 to-purple-600/20', textColor: 'text-purple-300', borderColor: 'border-purple-500/50' },
        'Strong': { emoji: '🟢', color: 'from-green-500/20 to-emerald-600/20', textColor: 'text-green-300', borderColor: 'border-green-500/50' },
        'Competent': { emoji: '🟠', color: 'from-orange-500/20 to-amber-600/20', textColor: 'text-orange-300', borderColor: 'border-orange-500/50' },
        'Developing': { emoji: '🔴', color: 'from-red-500/20 to-rose-600/20', textColor: 'text-red-300', borderColor: 'border-red-500/50' }
    };

    // Status badge configuration
    const statusConfig = {
        'excellent': { emoji: '✅', color: 'from-green-500/20 to-emerald-500/10', textColor: 'text-green-300', borderColor: 'border-green-500/40' },
        'good': { emoji: '👍', color: 'from-blue-500/20 to-cyan-500/10', textColor: 'text-blue-300', borderColor: 'border-blue-500/40' },
        'fair': { emoji: '⚠️', color: 'from-yellow-500/20 to-amber-500/10', textColor: 'text-yellow-300', borderColor: 'border-yellow-500/40' },
        'needs-work': { emoji: '🔧', color: 'from-red-500/20 to-rose-500/10', textColor: 'text-red-300', borderColor: 'border-red-500/40' }
    };

    const config = type === 'tier' ? tierConfig[value] : statusConfig[value.toLowerCase()];
    
    if (!config) return null;

    const sizeClasses = {
        sm: 'px-2 py-1 text-xs',
        md: 'px-3 py-1.5 text-sm',
        lg: 'px-4 py-2 text-base'
    };

    return (
        <motion.span
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`inline-flex items-center gap-1.5 rounded-lg border backdrop-blur-sm bg-gradient-to-r ${config.color} ${config.borderColor} ${config.textColor} font-semibold ${sizeClasses[size]}`}
        >
            <span className="text-lg">{config.emoji}</span>
            <span>{label || value}</span>
        </motion.span>
    );
};

export default Badge;
