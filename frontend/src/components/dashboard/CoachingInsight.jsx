import { motion } from 'framer-motion';

/**
 * CoachingInsight Component
 * Displays personalized AI-generated coaching message
 * Position: High visibility, second section after hero card
 */
const CoachingInsight = ({ score = 72, performanceLevel = 'Strong', categoryScores = {} }) => {
    // Generate personalized coaching message based on performance
    const generateInsight = () => {
        // Find weakest category
        const weakest = Object.entries(categoryScores || {})
            .sort(([, a], [, b]) => a - b)[0];

        const weakestCategory = weakest?.[0] || 'general';
        const weakestScore = weakest?.[1] || 0;

        const getCategoryName = (cat) => {
            const names = {
                answerQuality: 'Answer Quality',
                deliveryConfidence: 'Delivery Confidence',
                communicationClarity: 'Communication Clarity',
                nonVerbalPresence: 'Non-Verbal Presence'
            };
            return names[cat] || cat;
        };

        if (score >= 90) {
            return {
                emoji: '🌟',
                title: 'Exceptional Performance!',
                message: `You're in the top 10% of candidates. Your ${performanceLevel} performance demonstrates mastery across all key interview competencies. Focus on maintaining this excellence and showcasing your unique value proposition in your stories.`,
                actionCTA: 'Polish Your Unique Stories →'
            };
        } else if (score >= 75) {
            return {
                emoji: '🎯',
                title: 'Strong Foundation – Ready to Excel',
                message: `You're performing well and standing out from most candidates. A quick focus on improving your ${getCategoryName(weakestCategory)} (currently ${weakestScore}/100) could push you into the top 10% and make you truly memorable.`,
                actionCTA: `Master Your ${getCategoryName(weakestCategory)} →`
            };
        } else if (score >= 60) {
            return {
                emoji: '🚀',
                title: 'Good Start – Major Upside Potential',
                message: `You have a solid foundation. By systematically improving your ${getCategoryName(weakestCategory)} and refining your delivery, you can reach excellence within 1-2 weeks. This is your leverage point.`,
                actionCTA: 'Start Your 2-Week Improvement Plan →'
            };
        } else {
            return {
                emoji: '💪',
                title: 'Ready to Transform Your Interviews',
                message: `You have the potential to become a top candidate. Your interview is like a sales pitch – the better you practice these fundamentals, the better your results. Let's focus on ${getCategoryName(weakestCategory)} first.`,
                actionCTA: 'Begin Your Transformation →'
            };
        }
    };

    const insight = generateInsight();

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mb-8 relative overflow-hidden"
        >
            {/* Animated background gradient */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            <div className="relative glass-card border border-white/10 rounded-3xl p-8 backdrop-blur-sm">
                {/* Decorative element */}
                <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl opacity-20 pointer-events-none"
                     style={{ background: '#8b5cf6' }} />

                <div className="relative space-y-6">
                    {/* Header */}
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="flex items-start gap-4"
                    >
                        <div className="text-5xl flex-shrink-0">{insight.emoji}</div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">{insight.title}</h2>
                            <p className="text-xs text-gray-400 uppercase tracking-wider mt-1 font-semibold">
                                Personalized Coaching
                            </p>
                        </div>
                    </motion.div>

                    {/* Message */}
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.25 }}
                        className="text-base text-gray-300 leading-relaxed font-medium"
                    >
                        {insight.message}
                    </motion.p>

                    {/* Subpoints - Coaching bullets */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="space-y-3 bg-white/5 rounded-xl p-4 border border-white/10"
                    >
                        <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-3">
                            💡 Key Coaching Points
                        </p>
                        <div className="space-y-2">
                            <div className="flex items-start gap-3">
                                <span className="text-lg mt-1">✓</span>
                                <p className="text-sm text-gray-300">
                                    <strong>Practice with purpose:</strong> Record yourself answering 3 key questions. Play it back and identify what needs work.
                                </p>
                            </div>
                            <div className="flex items-start gap-3">
                                <span className="text-lg mt-1">✓</span>
                                <p className="text-sm text-gray-300">
                                    <strong>Use structured frameworks:</strong> STAR method for behavioral questions makes your answers memorable.
                                </p>
                            </div>
                            <div className="flex items-start gap-3">
                                <span className="text-lg mt-1">✓</span>
                                <p className="text-sm text-gray-300">
                                    <strong>Focus beats perfection:</strong> Pick ONE area to improve this week, not five. You'll see better results faster.
                                </p>
                            </div>
                        </div>
                    </motion.div>

                    {/* CTA Button */}
                    <motion.button
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.35 }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full py-3 px-4 rounded-xl font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 transition-all shadow-lg hover:shadow-xl cursor-pointer border border-white/10"
                    >
                        <span className="flex items-center justify-center gap-2">
                            <span>{insight.actionCTA.split(' ')[0]}</span>
                            <span>{insight.actionCTA.split('→')[0].trim()}</span>
                            <span>→</span>
                        </span>
                    </motion.button>

                    {/* Footer note */}
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="text-xs text-gray-400 text-center pt-2"
                    >
                        💬 Questions? Check our improvement roadmap below for specific action steps.
                    </motion.p>
                </div>
            </div>
        </motion.div>
    );
};

export default CoachingInsight;
