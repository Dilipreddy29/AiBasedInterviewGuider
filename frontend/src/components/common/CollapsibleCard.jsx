import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * CollapsibleCard Component
 * Reusable card with expand/collapse functionality
 * Fully accessible with keyboard navigation and ARIA support
 */
const CollapsibleCard = ({ 
    title, 
    subtitle,
    icon,
    children, 
    defaultOpen = false,
    badge,
    id
}) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const buttonRef = useRef(null);
    const contentId = id ? `${id}-content` : undefined;

    // Handle keyboard navigation
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen(!isOpen);
        } else if (e.key === 'Escape' && isOpen) {
            e.preventDefault();
            setIsOpen(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card border border-white/10 rounded-2xl overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500 transition-all"
        >
            <button
                ref={buttonRef}
                onClick={() => setIsOpen(!isOpen)}
                onKeyDown={handleKeyDown}
                aria-expanded={isOpen}
                aria-controls={contentId}
                className="w-full flex items-center justify-between p-5 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500 transition-all duration-200"
            >
                <div className="flex items-start gap-4 text-left flex-1">
                    {icon && <span className="text-3xl mt-1" aria-hidden="true">{icon}</span>}
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-white text-base">{title}</h3>
                            {badge && <span className="text-xs" role="status">{badge}</span>}
                        </div>
                        {subtitle && <p className="text-sm text-gray-400 mt-1">{subtitle}</p>}
                    </div>
                </div>
                
                <motion.div
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                    className="ml-4 flex-shrink-0"
                    aria-hidden="true"
                >
                    <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                    </svg>
                </motion.div>
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        id={contentId}
                        role="region"
                        aria-labelledby={`${id}-button` || undefined}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="border-t border-white/10 overflow-hidden"
                    >
                        <div className="p-5 bg-white/2 space-y-4">
                            {children}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default CollapsibleCard;
