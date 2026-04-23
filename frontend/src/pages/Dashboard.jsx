import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Line, Radar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    RadialLinearScale,
    Filler,
    Tooltip,
    Legend
} from 'chart.js';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getScoreInfo } from '../utils/scoreHelpers';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, RadialLinearScale, Filler, Tooltip, Legend);

const Dashboard = () => {
    const { user } = useAuth();
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [compareMode, setCompareMode] = useState(false);

    useEffect(() => {
        fetchResults();
    }, []);

    const fetchResults = async () => {
        try {
            const { data } = await API.get(`/results/user/${user._id}`);
            setResults(data);
        } catch (error) {
            console.error('Error fetching results:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="page-container">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {[1, 2, 3, 4].map((i, index) => (
                        <motion.div 
                            key={i} 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="skeleton h-64 rounded-2xl" 
                        />
                    ))}
                </div>
            </div>
        );
    }

    // Best score
    const bestResult = results.length > 0
        ? results.reduce((best, r) => (r.scoreId?.overallScore || 0) > (best.scoreId?.overallScore || 0) ? r : best, results[0])
        : null;

    // Line chart data — overall score trend
    const lineData = {
        labels: results.slice().reverse().map((_, i) => `Attempt ${i + 1}`),
        datasets: [
            {
                label: 'Overall Score',
                data: results.slice().reverse().map(r => r.scoreId?.overallScore || 0),
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#3b82f6',
                pointBorderWidth: 2,
                pointRadius: 5
            },
            ...(compareMode ? results.slice().reverse().slice(-3).map((_, idx) => {
                const colors = ['rgba(139, 92, 246, 0.8)', 'rgba(236, 72, 153, 0.8)', 'rgba(34, 211, 238, 0.8)'];
                return {
                    label: `Attempt ${results.length - 2 + idx}`,
                    data: [], // Placeholder
                    borderColor: colors[idx],
                    borderDash: [5, 5],
                    fill: false
                };
            }) : [])
        ]
    };

    const lineOptions = {
        responsive: true,
        plugins: {
            legend: { labels: { color: '#94a3b8' } },
            tooltip: { backgroundColor: '#1e293b', titleColor: '#fff', bodyColor: '#94a3b8', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1 }
        },
        scales: {
            x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.05)' } },
            y: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.05)' }, min: 0, max: 100 }
        }
    };

    // Radar chart — latest attempt breakdown
    const latestScore = results[0]?.scoreId;
    const radarData = {
        labels: ['Facial', 'Posture', 'Voice', 'Answer'],
        datasets: [{
            label: 'Latest Attempt',
            data: [
                latestScore?.facialScore || 0,
                latestScore?.postureScore || 0,
                latestScore?.voiceScore || 0,
                latestScore?.answerScore || 0
            ],
            backgroundColor: 'rgba(59, 130, 246, 0.15)',
            borderColor: '#3b82f6',
            borderWidth: 2,
            pointBackgroundColor: '#3b82f6',
            pointBorderWidth: 2,
            pointRadius: 5
        }]
    };

    const radarOptions = {
        responsive: true,
        plugins: { legend: { labels: { color: '#94a3b8' } } },
        scales: {
            r: {
                ticks: { color: '#64748b', backdropColor: 'transparent' },
                grid: { color: 'rgba(255,255,255,0.1)' },
                angleLines: { color: 'rgba(255,255,255,0.1)' },
                pointLabels: { color: '#94a3b8', font: { size: 12 } },
                min: 0,
                max: 100
            }
        }
    };

    return (
        <div className="page-container">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
                        <p className="text-gray-400 mt-1">Track your interview performance over time</p>
                    </div>
                    <Link to="/select-interview" className="gradient-btn mt-4 sm:mt-0">
                        New Interview
                    </Link>
                </div>

                {results.length === 0 ? (
                    <div className="flex flex-col items-center justify-center min-h-[50vh]">
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center flex flex-col items-center">
                            <div className="text-6xl mb-4">📊</div>
                            <h2 className="text-2xl font-bold text-white mb-2">No Interviews Yet</h2>
                            <p className="text-gray-400 mb-6 text-center max-w-sm">
                                You haven't completed any mock interviews. Start one now to get AI-powered feedback on your performance!
                            </p>
                            <Link to="/select-interview" className="gradient-btn pointer-events-auto">
                                Start Mock Interview
                            </Link>
                        </motion.div>
                    </div>
                ) : (
                    <>
                        {/* Best Score Card */}
                        {bestResult && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="glass-card p-6 mb-6 bg-gradient-to-r from-blue-500/10 to-purple-500/10 flex items-center justify-between"
                            >
                                <div>
                                    <span className="text-sm text-gray-400">🏆 Best Score</span>
                                    <div className="text-3xl font-bold text-blue-400 mt-1">
                                        {bestResult.scoreId?.overallScore || 0}/100
                                    </div>
                                    <span className="text-xs text-gray-500">
                                        {bestResult.interviewId?.type} · {bestResult.interviewId?.difficultyLevel}
                                    </span>
                                </div>
                                <div className={`text-lg font-bold px-4 py-2 rounded-xl ${getScoreInfo(bestResult.scoreId?.overallScore || 0).bgClass
                                    } ${getScoreInfo(bestResult.scoreId?.overallScore || 0).color}`}>
                                    {getScoreInfo(bestResult.scoreId?.overallScore || 0).label}
                                </div>
                            </motion.div>
                        )}

                        {/* Charts Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                            {/* Line Chart */}
                            <div className="glass-card p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-white font-semibold">Score Trend</h3>
                                    <button
                                        onClick={() => setCompareMode(!compareMode)}
                                        className={`text-xs px-3 py-1 rounded-lg transition-colors ${compareMode ? 'bg-blue-500/20 text-blue-400' : 'bg-white/5 text-gray-400 hover:text-white'
                                            }`}
                                    >
                                        Compare
                                    </button>
                                </div>
                                <Line data={lineData} options={lineOptions} />
                            </div>

                            {/* Radar Chart */}
                            <div className="glass-card p-6">
                                <h3 className="text-white font-semibold mb-4">Latest Breakdown</h3>
                                <Radar data={radarData} options={radarOptions} />
                            </div>
                        </div>

                        {/* Results Table */}
                        <div className="glass-card overflow-hidden">
                            <div className="p-5 border-b border-white/10">
                                <h3 className="text-white font-semibold">Previous Attempts</h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-white/10">
                                            <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Date</th>
                                            <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Type</th>
                                            <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Difficulty</th>
                                            <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Score</th>
                                            <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {results.map((r, index) => {
                                            const info = getScoreInfo(r.scoreId?.overallScore || 0);
                                            return (
                                                <motion.tr 
                                                    key={r._id} 
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    transition={{ delay: index * 0.05 }}
                                                    className="border-b border-white/10 hover:bg-white/5 transition-colors"
                                                >
                                                    <td className="p-4 text-gray-300">
                                                        {new Date(r.date).toLocaleDateString()}
                                                    </td>
                                                    <td className="p-4 text-gray-300">
                                                        {r.interviewId?.type || 'N/A'}
                                                    </td>
                                                    <td className="p-4">
                                                        <span className={`badge ${r.interviewId?.difficultyLevel === 'Easy' ? 'badge-green' :
                                                                r.interviewId?.difficultyLevel === 'Medium' ? 'badge-yellow' :
                                                                    'badge-red'
                                                            }`}>
                                                            {r.interviewId?.difficultyLevel || 'N/A'}
                                                        </span>
                                                    </td>
                                                    <td className="p-4">
                                                        <span className={`font-bold ${info.color}`}>
                                                            {r.scoreId?.overallScore || 0}/100
                                                        </span>
                                                    </td>
                                                    <td className="p-4">
                                                        <Link
                                                            to={`/feedback?id=${r._id}`}
                                                            className="text-blue-400 hover:text-blue-300 text-sm font-medium"
                                                        >
                                                            View Details
                                                        </Link>
                                                    </td>
                                                </motion.tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </motion.div>
        </div>
    );
};

export default Dashboard;
