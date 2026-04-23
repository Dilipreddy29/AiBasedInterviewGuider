import { motion } from 'framer-motion';

const PriorityBadge = ({ priority }) => {
    const styles = {
        high: 'bg-red-500/20 border-red-500/40 text-red-400',
        medium: 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400',
        low: 'bg-green-500/20 border-green-500/40 text-green-400'
    };

    const icons = {
        high: '🔴',
        medium: '🟡',
        low: '🟢'
    };

    return (
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-semibold ${styles[priority]}`}>
            {icons[priority]} {priority.toUpperCase()}
        </span>
    );
};

export default PriorityBadge;
