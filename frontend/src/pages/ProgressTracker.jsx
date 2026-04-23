import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Link } from 'react-router-dom';

const ProgressTracker = ({ userId }) => {
    const [results, setResults] = useState([]);
    const [goals, setGoals] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, [userId]);

    const fetchData = async () => {
        try {
            const [resultsRes, goalsRes, statsRes] = await Promise.all([
                fetch(`/api/results/user/${userId}?limit=20`),
                fetch('/api/goals'),
                fetch('/api/goals/stats')
            ]);

            const resultsData = await resultsRes.json();
            const goalsData = await goalsRes.json();
            const statsData = await statsRes.json();

            setResults(Array.isArray(resultsData) ? resultsData : []);
            setGoals(Array.isArray(goalsData) ? goalsData : []);
            setStats(statsData);
        } catch (error) {
            console.error('Failed to fetch progress data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="skeleton h-32 rounded-2xl" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="skeleton h-64 rounded-2xl" />
                    <div className="skeleton h-64 rounded-2xl" />
                </div>
            </div>
        );
    }

    // Prepare data for charts
    const chartData = results.reverse().map((r, i) => ({
        interview: `Interview ${i + 1}`,
        date: new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        overall: r.scoreId?.finalScore || r.scoreId?.overallScore || 0,
        answerQuality: r.scoreId?.categoryScores?.answerQuality || 0,
        deliveryConfidence: r.scoreId?.categoryScores?.deliveryConfidence || 0,
        communicationClarity: r.scoreId?.categoryScores?.communicationClarity || 0,
        nonVerbalPresence: r.scoreId?.categoryScores?.nonVerbalPresence || 0
    }));

    const avgScore = chartData.length > 0
        ? Math.round(chartData.reduce((sum, d) => sum + d.overall, 0) / chartData.length)
        : 0;

    const highestScore = chartData.length > 0
        ? Math.max(...chartData.map(d => d.overall))
        : 0;

    const latestScore = chartData.length > 0 ? chartData[chartData.length - 1].overall : 0;

    // Goal stats
    const goalStats = stats || { total: 0, completed: 0, inProgress: 0, byCategory: {} };
    const goalCompletionPercent = goalStats.total > 0
        ? Math.round((goalStats.completed / goalStats.total) * 100)
        : 0;

    // Category performance
    const categoryPerformance = chartData.length > 0
        ? [
            {
                name: 'Answer Quality',
                avg: Math.round(chartData.reduce((sum, d) => sum + d.answerQuality, 0) / chartData.length)
            },
            {
                name: 'Delivery Confidence',
                avg: Math.round(chartData.reduce((sum, d) => sum + d.deliveryConfidence, 0) / chartData.length)
            },
            {
                name: 'Communication Clarity',
                avg: Math.round(chartData.reduce((sum, d) => sum + d.communicationClarity, 0) / chartData.length)
            },
            {
                name: 'Non-Verbal Presence',
                avg: Math.round(chartData.reduce((sum, d) => sum + d.nonVerbalPresence, 0) / chartData.length)
            }
        ]
        : [];

    const COLORS = ['#10b981', '#f59e0b', '#3b82f6', '#8b5cf6'];

    return (
        <div className="space-y-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
            >
                {/* Header */}
                <div>
                    <h1 className="text-3xl font-bold text-white">Progress Dashboard</h1>
                    <p className="text-gray-400 mt-2">Track your interview improvement journey</p>
                </div>

                {/* Key Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="glass-card p-6 border border-white/10 rounded-xl">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Interviews</p>
                        <p className="text-4xl font-bold text-blue-400 mt-3">{results.length}</p>
                    </div>
                    <div className="glass-card p-6 border border-white/10 rounded-xl">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Average Score</p>
                        <p className="text-4xl font-bold text-green-400 mt-3">{avgScore}</p>
                    </div>
                    <div className="glass-card p-6 border border-white/10 rounded-xl">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Best Score</p>
                        <p className="text-4xl font-bold text-purple-400 mt-3">{highestScore}</p>
                    </div>
                    <div className="glass-card p-6 border border-white/10 rounded-xl">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Latest Score</p>
                        <p className="text-4xl font-bold text-cyan-400 mt-3">{latestScore}</p>
                    </div>
                </div>

                {/* Goals Progress */}
                {goalStats.total > 0 && (
                    <div className="glass-card p-6 border border-white/10 rounded-xl">
                        <h3 className="text-lg font-semibold text-white mb-4">Goal Achievement</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="flex flex-col items-center">
                                <div className="relative w-32 h-32 mb-4">
                                    <svg className="w-full h-full transform -rotate-90">
                                        <circle cx="64" cy="64" r="56" fill="none" stroke="#374151" strokeWidth="8" />
                                        <motion.circle
                                            cx="64"
                                            cy="64"
                                            r="56"
                                            fill="none"
                                            stroke="#10b981"
                                            strokeWidth="8"
                                            strokeDasharray={`${351.86 * goalCompletionPercent / 100} 351.86`}
                                            initial={{ strokeDasharray: '0 351.86' }}
                                            animate={{ strokeDasharray: `${351.86 * goalCompletionPercent / 100} 351.86` }}
                                            transition={{ duration: 1 }}
                                        />
                                    </svg>
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <span className="text-3xl font-bold text-white">{goalCompletionPercent}%</span>
                                    </div>
                                </div>
                                <p className="text-sm text-gray-400 text-center">Goals Completed</p>
                            </div>
                            <div className="md:col-span-2 space-y-3">
                                <div>
                                    <div className="flex justify-between mb-2">
                                        <span className="text-sm font-semibold text-gray-300">Total Goals</span>
                                        <span className="text-sm font-bold text-white">{goalStats.total}</span>
                                    </div>
                                </div>
                                <div>
                                    <div className="flex justify-between mb-2">
                                        <span className="text-sm font-semibold text-gray-300">Completed</span>
                                        <span className="text-sm font-bold text-green-400">{goalStats.completed}</span>
                                    </div>
                                </div>
                                <div>
                                    <div className="flex justify-between mb-2">
                                        <span className="text-sm font-semibold text-gray-300">In Progress</span>
                                        <span className="text-sm font-bold text-blue-400">{goalStats.inProgress}</span>
                                    </div>
                                </div>
                                {Object.entries(goalStats.byCategory).length > 0 && (
                                    <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
                                        <p className="text-xs font-semibold text-gray-400 uppercase">By Category</p>
                                        {Object.entries(goalStats.byCategory).map(([cat, data]) => (
                                            <div key={cat} className="flex justify-between text-xs">
                                                <span className="text-gray-400">{cat}</span>
                                                <span className="text-white">{data.completed}/{data.total}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Overall Score Trend */}
                {chartData.length > 0 && (
                    <div className="glass-card p-6 border border-white/10 rounded-xl">
                        <h3 className="text-lg font-semibold text-white mb-4">Score Progression</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                <XAxis dataKey="date" stroke="#9ca3af" />
                                <YAxis stroke="#9ca3af" domain={[0, 100]} />
                                <Tooltip
                                    contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)' }}
                                    labelStyle={{ color: '#fff' }}
                                />
                                <Area type="monotone" dataKey="overall" stroke="#3b82f6" fillOpacity={1} fill="url(#colorScore)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                )}

                {/* Category Performance */}
                {categoryPerformance.length > 0 && (
                    <div className="glass-card p-6 border border-white/10 rounded-xl">
                        <h3 className="text-lg font-semibold text-white mb-4">Category Averages</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={categoryPerformance}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                <XAxis dataKey="name" stroke="#9ca3af" angle={-45} textAnchor="end" height={80} />
                                <YAxis stroke="#9ca3af" domain={[0, 100]} />
                                <Tooltip
                                    contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)' }}
                                    labelStyle={{ color: '#fff' }}
                                />
                                <Bar dataKey="avg" radius={[8, 8, 0, 0]}>
                                    {categoryPerformance.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}

                {/* Recent Interviews */}
                {results.length > 0 && (
                    <div className="glass-card p-6 border border-white/10 rounded-xl">
                        <h3 className="text-lg font-semibold text-white mb-4">Recent Interviews</h3>
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                            {results.slice(-5).reverse().map((result, i) => (
                                <motion.div
                                    key={result._id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="flex items-center justify-between p-4 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 transition-all"
                                >
                                    <div className="flex-1">
                                        <p className="text-sm font-semibold text-white">
                                            {new Date(result.date).toLocaleDateString('en-US', { 
                                                month: 'short', 
                                                day: 'numeric', 
                                                hour: '2-digit', 
                                                minute: '2-digit' 
                                            })}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {result.interviewId?.type || 'Interview'} • {result.interviewId?.difficultyLevel || 'N/A'}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <p className="text-2xl font-bold text-blue-400">
                                                {result.scoreId?.finalScore || result.scoreId?.overallScore || 0}
                                            </p>
                                            <p className="text-xs text-gray-400">/ 100</p>
                                        </div>
                                        <Link
                                            to={`/feedback?id=${result._id}`}
                                            className="px-3 py-2 text-xs rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-all"
                                        >
                                            View
                                        </Link>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Empty State */}
                {results.length === 0 && (
                    <div className="glass-card p-12 border border-white/10 rounded-xl text-center">
                        <p className="text-gray-400 text-lg mb-4">No interviews yet</p>
                        <Link to="/select-interview" className="inline-block px-6 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 font-semibold">
                            Start Your First Interview
                        </Link>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export default ProgressTracker;
