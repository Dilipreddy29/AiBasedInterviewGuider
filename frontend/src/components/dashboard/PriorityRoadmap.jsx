import { motion } from 'framer-motion';
import CollapsibleCard from '../common/CollapsibleCard';
import ProgressBar from '../common/ProgressBar';

/**
 * PriorityRoadmap Component
 * Ranked action items with expandable details, impact scores, and 4-step action plans
 * Shows current state, target, business rationale, and how-tos
 */
const PriorityRoadmap = ({ categoryScores = {}, targetScore = 91 }) => {
    // Generate priorities based on weakest categories
    const generatePriorities = () => {
        const entries = Object.entries(categoryScores || {})
            .map(([key, val]) => ({ category: key, score: val }))
            .sort((a, b) => a.score - b.score); // Weakest first

        return entries.slice(0, 3).map((entry, idx) => ({
            rank: idx + 1,
            category: entry.category,
            score: entry.score,
            targetScore: Math.min(entry.score + 15, 95),
            impact: (entry.score < 60) ? 12 : (entry.score < 75) ? 8 : 4,
            timeEstimate: (entry.score < 60) ? '1-2 weeks' : (entry.score < 75) ? '1 week' : '3-5 days',
            difficulty: (entry.score < 60) ? 'Medium' : (entry.score < 75) ? 'Low' : 'Very Low'
        }));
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

    const getCategoryIcon = (category) => {
        const icons = {
            answerQuality: '📝',
            deliveryConfidence: '💪',
            communicationClarity: '🎤',
            nonVerbalPresence: '🧍'
        };
        return icons[category] || '⭐';
    };

    const getActionPlans = (category) => {
        const plans = {
            answerQuality: [
                { step: 1, title: 'Use the STAR method', desc: 'Structure answers: Situation → Task → Action → Result' },
                { step: 2, title: 'Add specific metrics', desc: 'Quantify impact: "Increased efficiency by 35%" instead of "improved"' },
                { step: 3, title: 'Practice 3 key stories', desc: 'Prepare detailed 2-min responses about your top achievements' },
                { step: 4, title: 'Record yourself', desc: 'Practice once daily for 5 days, review and refine' }
            ],
            deliveryConfidence: [
                { step: 1, title: 'Eliminate filler words', desc: 'Practice pausing instead of saying "um", "uh", "like"' },
                { step: 2, title: 'Control your pace', desc: 'Aim for 120-150 words per minute - slower = more authoritative' },
                { step: 3, title: 'Breathe deliberately', desc: 'Take deep breaths between thoughts to reset' },
                { step: 4, title: 'Mock interviews', desc: 'Do 2 practice interviews with a friend or mentor' }
            ],
            communicationClarity: [
                { step: 1, title: 'Simplify your language', desc: 'Avoid jargon - explain technical terms to 5-year-olds' },
                { step: 2, title: 'Use signposting phrases', desc: 'Start with "There are 3 key points...", "First...", "In summary..."' },
                { step: 3, title: 'Practice active listening', desc: 'Listen carefully to questions and ask clarifying questions' },
                { step: 4, title: 'Record and review', desc: 'Listen back to identify unclear sections, re-record' }
            ],
            nonVerbalPresence: [
                { step: 1, title: 'Eye contact practice', desc: 'Look directly at camera/interviewer 70% of the time' },
                { step: 2, title: 'Posture check', desc: 'Sit forward, shoulders back, avoid crossing arms' },
                { step: 3, title: 'Facial expressions', desc: 'Smile naturally, nod to show engagement' },
                { step: 4, title: 'Video mock interview', desc: 'Record yourself to catch body language issues' }
            ]
        };
        return plans[category] || plans.answerQuality;
    };

    const getMedalEmoji = (rank) => {
        const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
        return medals[rank] || '📌';
    };

    const priorities = generatePriorities();

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-8 space-y-4"
        >
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Priority Improvement Roadmap</h2>
                <p className="text-sm text-gray-400">3-Week Plan to Reach {targetScore}/100 (Top 25%)</p>
            </div>

            <div className="space-y-4">
                {priorities.map((priority, idx) => (
                    <motion.div
                        key={priority.category}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 + idx * 0.1 }}
                    >
                        <CollapsibleCard
                            title={getCategoryName(priority.category)}
                            subtitle={`Current: ${priority.score}/100 → Target: ${priority.targetScore}/100 (+${priority.targetScore - priority.score} points)`}
                            icon={getMedalEmoji(priority.rank)}
                            badge={
                                <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                    priority.impact >= 12 ? 'bg-red-500/20 text-red-300' :
                                    priority.impact >= 8 ? 'bg-yellow-500/20 text-yellow-300' :
                                    'bg-green-500/20 text-green-300'
                                }`}>
                                    +{priority.impact} impact
                                </span>
                            }
                        >
                            <div className="space-y-6">
                                {/* Key Stats */}
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                                        <p className="text-xs text-gray-400">Time Estimate</p>
                                        <p className="text-sm font-semibold text-white mt-1">
                                            {priority.timeEstimate}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                                        <p className="text-xs text-gray-400">Difficulty</p>
                                        <p className="text-sm font-semibold text-white mt-1">
                                            {priority.difficulty}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                                        <p className="text-xs text-gray-400">Score Impact</p>
                                        <p className="text-sm font-semibold text-white mt-1">
                                            +{priority.impact} points
                                        </p>
                                    </div>
                                </div>

                                {/* Progress Visualization */}
                                <div className="space-y-3">
                                    <div>
                                        <p className="text-sm font-semibold text-white mb-2">Current Performance</p>
                                        <ProgressBar 
                                            percentage={priority.score} 
                                            label="Score"
                                            showPercentage={false}
                                        />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-white mb-2">Target Performance</p>
                                        <ProgressBar 
                                            percentage={priority.targetScore} 
                                            label="Goal"
                                            showPercentage={false}
                                        />
                                    </div>
                                </div>

                                {/* Business Rationale */}
                                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                                    <p className="text-xs text-blue-300 uppercase tracking-wider font-semibold mb-2">
                                        💡 Why It Matters to Recruiters
                                    </p>
                                    <p className="text-sm text-blue-200 leading-relaxed">
                                        {priority.score < 60 && `This is a critical gap. Most candidates score 70+ here. Improving this will immediately boost your overall competitiveness.`}
                                        {priority.score >= 60 && priority.score < 75 && `This is a key differentiator. Moving from "good" to "excellent" here will make you memorable and competitive for top-tier interviews.`}
                                        {priority.score >= 75 && `Polish this area to stand out. Small improvements here can be the difference between good and exceptional candidates.`}
                                    </p>
                                </div>

                                {/* 4-Step Action Plan */}
                                <div>
                                    <p className="text-sm font-semibold text-white mb-4">4-Step Action Plan</p>
                                    <div className="space-y-3">
                                        {getActionPlans(priority.category).map((plan, pidx) => (
                                            <motion.div
                                                key={plan.step}
                                                initial={{ opacity: 0, x: 10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.6 + pidx * 0.05 }}
                                                className="flex gap-4 p-3 rounded-lg bg-white/5 border border-white/10"
                                            >
                                                <div className="flex-shrink-0">
                                                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 text-white font-bold text-sm">
                                                        {plan.step}
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-white text-sm">{plan.title}</p>
                                                    <p className="text-xs text-gray-400 mt-1">{plan.desc}</p>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>

                                {/* Timeline */}
                                <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                                    <p className="text-xs text-green-300 uppercase tracking-wider font-semibold mb-2">
                                        ✨ Expected Outcome
                                    </p>
                                    <p className="text-sm text-green-200">
                                        After 1-2 weeks of focused practice, you should see +{priority.impact} point improvement, reaching {priority.targetScore}/100 in {getCategoryName(priority.category)}.
                                    </p>
                                </div>
                            </div>
                        </CollapsibleCard>
                    </motion.div>
                ))}
            </div>

            {/* Overall Timeline */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="mt-6 p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20"
            >
                <p className="text-sm font-semibold text-white mb-3">📅 3-Week Cumulative Timeline</p>
                <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                        <p className="text-2xl font-bold text-purple-300">Week 1</p>
                        <p className="text-xs text-gray-400 mt-1">Focus on {priorities[0] ? getCategoryName(priorities[0].category) : 'Priority 1'}</p>
                        <p className="text-sm font-semibold text-white mt-2">+{priorities[0]?.impact || 0}</p>
                    </div>
                    <div className="text-center">
                        <p className="text-2xl font-bold text-pink-300">Week 2</p>
                        <p className="text-xs text-gray-400 mt-1">Add {priorities[1] ? getCategoryName(priorities[1].category) : 'Priority 2'}</p>
                        <p className="text-sm font-semibold text-white mt-2">+{(priorities[0]?.impact || 0) + (priorities[1]?.impact || 0)}</p>
                    </div>
                    <div className="text-center">
                        <p className="text-2xl font-bold text-blue-300">Week 3</p>
                        <p className="text-xs text-gray-400 mt-1">Polish {priorities[2] ? getCategoryName(priorities[2].category) : 'Priority 3'}</p>
                        <p className="text-sm font-semibold text-white mt-2">→ {targetScore}/100 🎯</p>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
};

export default PriorityRoadmap;
