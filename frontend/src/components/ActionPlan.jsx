import { motion } from 'framer-motion';
import PriorityBadge from './PriorityBadge';

const ActionPlan = ({ categoryScores = {}, suggestions = [], metrics = {} }) => {
    // Generate priorities based on category scores and suggestions
    const generatePriorities = () => {
        const priorities = [];

        // Priority 1: Lowest scoring category
        const cats = Object.entries(categoryScores || {}).sort(([, a], [, b]) => a - b);
        if (cats.length > 0 && cats[0][1] < 70) {
            const lowCat = cats[0];
            const catNames = {
                answerQuality: 'answer relevance and depth',
                deliveryConfidence: 'delivery confidence and vocal variety',
                communicationClarity: 'communication clarity and filler words',
                nonVerbalPresence: 'non-verbal presence and body language'
            };
            const catImpacts = {
                answerQuality: 'Directly impacts recruiter perception of your expertise',
                deliveryConfidence: 'Shows confidence and reduces interview anxiety',
                communicationClarity: 'Makes your ideas clear and memorable',
                nonVerbalPresence: 'Projects professionalism and engagement'
            };

            priorities.push({
                step: 1,
                priority: 'high',
                category: lowCat[0],
                title: `Improve ${catNames[lowCat[0]]}`,
                score: lowCat[1],
                why: catImpacts[lowCat[0]],
                how: [
                    'Focus on this area for the next 2-3 practice sessions',
                    'Review the per-question feedback for specific tips',
                    'Practice with a friend or mentor for accountability',
                    'Record yourself and compare to your target performance'
                ]
            });
        }

        // Priority 2: Second lowest
        if (cats.length > 1 && cats[1][1] < 75) {
            const midCat = cats[1];
            const catNames = {
                answerQuality: 'add specific examples',
                deliveryConfidence: 'build vocal confidence',
                communicationClarity: 'eliminate filler words',
                nonVerbalPresence: 'maintain consistent eye contact'
            };

            priorities.push({
                step: 2,
                priority: 'medium',
                category: midCat[0],
                title: `Secondary focus: ${catNames[midCat[0]]}`,
                score: midCat[1],
                why: 'This will move you from Developing to Competent tier',
                how: [
                    'Practice answering questions with a specific structure',
                    'Record 3-5 practice responses this week',
                    'Ask for feedback from peers or mentors'
                ]
            });
        }

        // Priority 3: Polish (highest scoring but <85)
        const highCats = Object.entries(categoryScores || {}).sort(([, a], [, b]) => b - a);
        if (highCats.length > 0 && highCats[0][1] >= 70 && highCats[0][1] < 85) {
            const highCat = highCats[0];
            priorities.push({
                step: 3,
                priority: 'low',
                category: highCat[0],
                title: 'Polish your strongest area to exceptional',
                score: highCat[1],
                why: 'Small gains here can push you from Strong to Exceptional',
                how: [
                    'Review top performers and study their techniques',
                    'Practice refinement rather than fundamental changes',
                    'Focus on consistency across all questions'
                ]
            });
        }

        return priorities;
    };

    const priorities = generatePriorities();

    const getCategoryName = (category) => {
        const names = {
            answerQuality: 'Answer Quality',
            deliveryConfidence: 'Delivery Confidence',
            communicationClarity: 'Communication Clarity',
            nonVerbalPresence: 'Non-Verbal Presence'
        };
        return names[category] || category;
    };

    if (priorities.length === 0) {
        return null;
    }

    return (
        <div className="mb-8">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Your Action Plan</h2>
                <p className="text-sm text-gray-400">Prioritized improvement roadmap</p>
            </div>

            <div className="space-y-4">
                {priorities.map((p, idx) => (
                    <motion.div
                        key={p.step}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.15 }}
                        className="glass-card p-6 border border-white/10 hover:border-white/20 transition-all"
                    >
                        {/* Header */}
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <span className="text-3xl font-bold text-gray-500">#{p.step}</span>
                                <div>
                                    <h3 className="text-lg font-bold text-white">{p.title}</h3>
                                    <p className="text-xs text-gray-400 mt-1">
                                        {getCategoryName(p.category)} ({p.score}/100)
                                    </p>
                                </div>
                            </div>
                            <PriorityBadge priority={p.priority} />
                        </div>

                        {/* Why Section */}
                        <div className="mb-4 pl-16 py-3 bg-white/5 rounded-lg border border-white/10">
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Why This Matters</p>
                            <p className="text-sm text-gray-200 mt-2">{p.why}</p>
                        </div>

                        {/* How Section */}
                        <div className="pl-16">
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">How to Implement</p>
                            <ul className="space-y-2">
                                {p.how.map((step, i) => (
                                    <li key={i} className="flex items-start gap-3 text-sm text-gray-300">
                                        <span className="text-gray-500 flex-shrink-0">→</span>
                                        <span>{step}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Summary */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg"
            >
                <p className="text-sm text-blue-400">
                    <strong>💡 Tip:</strong> Focus on {priorities.length > 0 ? `priority #1 (${priorities[0].title.toLowerCase()})` : 'one area at a time'}. 
                    You'll see the biggest improvement fastest by doing one thing really well.
                </p>
            </motion.div>
        </div>
    );
};

export default ActionPlan;
