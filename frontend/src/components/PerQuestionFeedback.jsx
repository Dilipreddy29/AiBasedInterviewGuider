import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const PerQuestionFeedback = ({ questions = [], perQuestionScores = [] }) => {
    const [expandedId, setExpandedId] = useState(null);

    const getScoreColor = (s) => {
        if (s >= 80) return 'text-green-400';
        if (s >= 60) return 'text-blue-400';
        if (s >= 40) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getScoreBg = (s) => {
        if (s >= 80) return 'bg-green-500/10 border-green-500/30';
        if (s >= 60) return 'bg-blue-500/10 border-blue-500/30';
        if (s >= 40) return 'bg-yellow-500/10 border-yellow-500/30';
        return 'bg-red-500/10 border-red-500/30';
    };

    // Merge questions with scores
    const mergedQuestions = perQuestionScores.map((pq, idx) => ({
        id: pq.questionId || `q${idx}`,
        index: idx + 1,
        score: pq.answerScore || 0,
        transcription: pq.transcription || '',
        feedback: pq.feedback || '',
        // Parse improvements from feedback or use defaults
        improvements: pq.improvements || parseImprovements(pq.feedback),
        suggestedAnswer: pq.suggestedAnswer || generateSuggestedAnswer(pq.feedback, pq.transcription)
    }));

    function parseImprovements(feedback) {
        // Try to extract bullet points from feedback
        if (!feedback) return [];
        const lines = feedback.split('\n').filter(line => line.trim());
        return lines.slice(0, 3).map(line => line.replace(/^[-•*]\s*/, '').trim());
    }

    function generateSuggestedAnswer(feedback, original) {
        // Generate a suggested answer based on the feedback
        // In production, this might come from the backend
        if (!feedback || !original) return 'Practice your answer with more specific examples and concrete metrics.';
        
        const suggestions = [];
        if (feedback.toLowerCase().includes('metric') || feedback.toLowerCase().includes('number')) {
            suggestions.push('add quantifiable results');
        }
        if (feedback.toLowerCase().includes('specific') || feedback.toLowerCase().includes('example')) {
            suggestions.push('include concrete examples');
        }
        if (feedback.toLowerCase().includes('clear') || feedback.toLowerCase().includes('structure')) {
            suggestions.push('structure your response clearly');
        }
        
        const suffix = suggestions.length > 0 ? ` and ${suggestions.join(', ')}` : '.';
        return `Expand your answer to provide more detail${suffix}`;
    }

    if (mergedQuestions.length === 0) {
        return null;
    }

    return (
        <div className="mb-8">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Per-Question Feedback</h2>
                <p className="text-sm text-gray-400">Review each answer with actionable improvements</p>
            </div>

            <div className="space-y-3">
                {mergedQuestions.map((q, idx) => (
                    <motion.div
                        key={q.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className={`glass-card border cursor-pointer transition-all ${
                            expandedId === q.id
                                ? `${getScoreBg(q.score)} p-6`
                                : 'p-4 border-white/10 hover:border-white/20'
                        }`}
                        onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
                    >
                        {/* Collapsed View */}
                        {expandedId !== q.id && (
                            <div className="flex items-center justify-between">
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-gray-400">Question {q.index}</p>
                                    <p className="text-white font-semibold mt-1 line-clamp-1">
                                        "{q.transcription.substring(0, 60)}..."
                                    </p>
                                </div>
                                <div className="flex items-center gap-4">
                                    <span className={`text-lg font-bold ${getScoreColor(q.score)}`}>
                                        {q.score}/100
                                    </span>
                                    <span className="text-gray-500">→</span>
                                </div>
                            </div>
                        )}

                        {/* Expanded View */}
                        <AnimatePresence>
                            {expandedId === q.id && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-4"
                                >
                                    {/* Score Header */}
                                    <div className="flex items-center justify-between pb-4 border-b border-white/10">
                                        <p className="text-lg font-bold text-white">Question {q.index}</p>
                                        <span className={`text-2xl font-bold ${getScoreColor(q.score)}`}>
                                            {q.score}/100
                                        </span>
                                    </div>

                                    {/* Your Answer */}
                                    <div>
                                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Your Answer</p>
                                        <p className="text-sm text-gray-300 p-3 rounded-lg bg-black/30 italic line-clamp-3">
                                            "{q.transcription}"
                                        </p>
                                    </div>

                                    {/* Main Feedback */}
                                    {q.feedback && (
                                        <div>
                                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">💡 Key Feedback</p>
                                            <p className="text-sm text-gray-300">{q.feedback}</p>
                                        </div>
                                    )}

                                    {/* Suggested Answer */}
                                    <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/20 p-4 rounded-lg">
                                        <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-2">📝 Suggested Better Answer</p>
                                        <p className="text-sm text-gray-200 font-mono leading-relaxed">
                                            {q.suggestedAnswer}
                                        </p>
                                    </div>

                                    {/* What to Improve */}
                                    {q.improvements.length > 0 && (
                                        <div>
                                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">✏️ What to Improve</p>
                                            <ul className="space-y-2">
                                                {q.improvements.slice(0, 3).map((imp, i) => (
                                                    <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                                                        <span className="text-blue-400 flex-shrink-0">•</span>
                                                        <span>{imp}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {/* Close Hint */}
                                    <p className="text-xs text-gray-500 text-center pt-2">Click to collapse</p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default PerQuestionFeedback;
