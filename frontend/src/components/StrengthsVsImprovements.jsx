import { motion } from 'framer-motion';

const StrengthsVsImprovements = ({ strengths = [], weaknesses = [] }) => {
    return (
        <div className="mb-8">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Your Profile</h2>
                <p className="text-sm text-gray-400">What you're doing well vs what needs attention</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Strengths */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 }}
                    className="glass-card p-6 bg-gradient-to-br from-green-500/5 to-emerald-500/5 border-green-500/20"
                >
                    <h3 className="text-sm font-bold text-green-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                        ✅ Your Strengths
                    </h3>
                    <ul className="space-y-3">
                        {(strengths || []).map((s, i) => (
                            <motion.li
                                key={i}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.2 + i * 0.05 }}
                                className="flex items-start gap-3"
                            >
                                <span className="text-green-400 flex-shrink-0 mt-1 text-lg">✓</span>
                                <span className="text-sm text-gray-200">{s}</span>
                            </motion.li>
                        ))}
                        {strengths.length === 0 && (
                            <li className="text-sm text-gray-400 italic">No strengths data available</li>
                        )}
                    </ul>
                </motion.div>

                {/* Improvements */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 }}
                    className="glass-card p-6 bg-gradient-to-br from-amber-500/5 to-yellow-500/5 border-amber-500/20"
                >
                    <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                        🔧 Quick Improvements
                    </h3>
                    <ul className="space-y-3">
                        {(weaknesses || []).map((w, i) => (
                            <motion.li
                                key={i}
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.25 + i * 0.05 }}
                                className="flex items-start gap-3"
                            >
                                <span className="text-amber-400 flex-shrink-0 mt-1 text-lg">→</span>
                                <span className="text-sm text-gray-200">{w}</span>
                            </motion.li>
                        ))}
                        {weaknesses.length === 0 && (
                            <li className="text-sm text-gray-400 italic">No improvement areas identified</li>
                        )}
                    </ul>
                </motion.div>
            </div>
        </div>
    );
};

export default StrengthsVsImprovements;
