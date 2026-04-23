import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const TrendComparison = ({ currentScore, userId }) => {
    const [previousScores, setPreviousScores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [trendData, setTrendData] = useState([]);

    useEffect(() => {
        fetchPreviousScores();
    }, [userId]);

    const fetchPreviousScores = async () => {
        try {
            const response = await fetch(`/api/results/user/${userId}?limit=5`);
            const data = await response.json();
            
            if (Array.isArray(data)) {
                const scores = data
                    .filter(r => r.scoreId)
                    .reverse()
                    .map((r, i) => ({
                        interview: `Interview ${i + 1}`,
                        date: new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                        overall: r.scoreId?.finalScore || r.scoreId?.overallScore || 0,
                        answerQuality: r.scoreId?.categoryScores?.answerQuality || 0,
                        deliveryConfidence: r.scoreId?.categoryScores?.deliveryConfidence || 0,
                        communicationClarity: r.scoreId?.categoryScores?.communicationClarity || 0,
                        nonVerbalPresence: r.scoreId?.categoryScores?.nonVerbalPresence || 0
                    }));
                
                setPreviousScores(scores);
                setTrendData(scores);
            }
        } catch (error) {
            console.error('Failed to fetch previous scores:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="mb-8">
                <div className="skeleton h-64 rounded-2xl" />
            </div>
        );
    }

    if (trendData.length === 0) {
        return null;
    }

    // Calculate improvements
    const currentOverall = currentScore?.finalScore || currentScore?.overallScore || 0;
    const previousOverall = trendData[trendData.length - 2]?.overall || trendData[0]?.overall || 0;
    const improvement = currentOverall - previousOverall;
    const improvementPercent = previousOverall > 0 ? ((improvement / previousOverall) * 100).toFixed(1) : 0;

    return (
        <div className="mb-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
            >
                {/* Header */}
                <div>
                    <h2 className="text-2xl font-bold text-white mb-2">Interview Progress</h2>
                    <p className="text-sm text-gray-400">Compare your performance across recent interviews</p>
                </div>

                {/* Improvement Indicator */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="glass-card p-4 border border-white/10">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Current Score</p>
                        <p className="text-3xl font-bold text-blue-400 mt-2">{Math.round(currentOverall)}</p>
                    </div>
                    <div className={`glass-card p-4 border ${improvement >= 0 ? 'border-green-500/30' : 'border-red-500/30'}`}>
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Improvement</p>
                        <p className={`text-3xl font-bold mt-2 ${improvement >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {improvement >= 0 ? '+' : ''}{improvement.toFixed(1)}
                        </p>
                        <p className={`text-xs mt-1 ${improvement >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {improvement >= 0 ? '↑' : '↓'} {Math.abs(improvementPercent)}%
                        </p>
                    </div>
                    <div className="glass-card p-4 border border-white/10">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Interviews</p>
                        <p className="text-3xl font-bold text-purple-400 mt-2">{trendData.length}</p>
                    </div>
                </div>

                {/* Overall Score Trend */}
                <div className="glass-card p-6 border border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4">Overall Score Trend</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={trendData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey="date" stroke="#9ca3af" />
                            <YAxis stroke="#9ca3af" domain={[0, 100]} />
                            <Tooltip 
                                contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                                labelStyle={{ color: '#fff' }}
                            />
                            <Line 
                                type="monotone" 
                                dataKey="overall" 
                                stroke="#3b82f6" 
                                strokeWidth={3}
                                dot={{ fill: '#3b82f6', r: 6 }}
                                activeDot={{ r: 8 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Category Scores Comparison */}
                <div className="glass-card p-6 border border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4">Category Performance Trend</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={trendData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey="date" stroke="#9ca3af" />
                            <YAxis stroke="#9ca3af" domain={[0, 100]} />
                            <Tooltip 
                                contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                                labelStyle={{ color: '#fff' }}
                            />
                            <Legend />
                            <Bar dataKey="answerQuality" stackId="a" fill="#10b981" name="Answer Quality" />
                            <Bar dataKey="deliveryConfidence" stackId="a" fill="#f59e0b" name="Delivery Confidence" />
                            <Bar dataKey="communicationClarity" stackId="a" fill="#3b82f6" name="Communication Clarity" />
                            <Bar dataKey="nonVerbalPresence" stackId="a" fill="#8b5cf6" name="Non-Verbal Presence" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Category Breakdown */}
                <div className="glass-card p-6 border border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4">Category Improvements</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {['answerQuality', 'deliveryConfidence', 'communicationClarity', 'nonVerbalPresence'].map(category => {
                            const categoryLabel = {
                                answerQuality: 'Answer Quality',
                                deliveryConfidence: 'Delivery Confidence',
                                communicationClarity: 'Communication Clarity',
                                nonVerbalPresence: 'Non-Verbal Presence'
                            }[category];

                            const current = currentScore?.categoryScores?.[category] || 0;
                            const previous = trendData[trendData.length - 2]?.[category] || trendData[0]?.[category] || 0;
                            const change = current - previous;
                            const changePercent = previous > 0 ? ((change / previous) * 100).toFixed(0) : 0;

                            return (
                                <div key={category} className="p-4 rounded-lg bg-white/5 border border-white/10">
                                    <p className="text-sm font-semibold text-gray-300">{categoryLabel}</p>
                                    <div className="flex items-center justify-between mt-3">
                                        <p className="text-2xl font-bold text-white">{Math.round(current)}</p>
                                        <span className={`text-sm font-semibold px-2 py-1 rounded ${change >= 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                            {change >= 0 ? '↑' : '↓'} {Math.abs(changePercent)}%
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Quick Insights */}
                <div className="glass-card p-6 border border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-3">Quick Insights</h3>
                    <ul className="space-y-2">
                        {improvement >= 5 && (
                            <li className="flex items-start gap-2 text-sm text-green-400">
                                <span className="text-lg">✓</span>
                                <span>Great progress! You've improved by {improvement.toFixed(1)} points since your last interview.</span>
                            </li>
                        )}
                        {improvement < 5 && improvement > -5 && (
                            <li className="flex items-start gap-2 text-sm text-blue-400">
                                <span className="text-lg">→</span>
                                <span>Your performance is consistent. Focus on weak categories to drive improvement.</span>
                            </li>
                        )}
                        {improvement <= -5 && (
                            <li className="flex items-start gap-2 text-sm text-yellow-400">
                                <span className="text-lg">!</span>
                                <span>Your score decreased slightly. Review the action plan above for targeted improvements.</span>
                            </li>
                        )}
                        <li className="flex items-start gap-2 text-sm text-gray-400">
                            <span className="text-lg">💡</span>
                            <span>Compare your weakest categories across interviews to track long-term progress.</span>
                        </li>
                    </ul>
                </div>
            </motion.div>
        </div>
    );
};

export default TrendComparison;
