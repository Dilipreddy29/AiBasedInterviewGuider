import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import API from '../../api/axios';
import {
    UsersIcon,
    AcademicCapIcon,
    ChartBarIcon,
    ClockIcon
} from '@heroicons/react/24/outline';

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const { data } = await API.get('/admin/reports');
            setStats(data);
        } catch (error) {
            console.error('Error fetching admin stats:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="page-container">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-28 rounded-2xl" />)}
                </div>
                <div className="skeleton h-64 rounded-2xl" />
            </div>
        );
    }

    const statCards = [
        { icon: UsersIcon, label: 'Total Users', value: stats?.totalUsers || 0, color: 'text-blue-400', bg: 'bg-blue-500/10' },
        { icon: AcademicCapIcon, label: 'Total Interviews', value: stats?.totalInterviews || 0, color: 'text-purple-400', bg: 'bg-purple-500/10' },
        { icon: ChartBarIcon, label: 'Avg Score', value: `${stats?.avgScore || 0}/100`, color: 'text-green-400', bg: 'bg-green-500/10' },
        { icon: ClockIcon, label: 'Completed', value: stats?.completedInterviews || 0, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    ];

    return (
        <div className="page-container">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <h1 className="text-3xl font-bold text-white mb-8">Admin Dashboard</h1>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {statCards.map((card, i) => (
                        <motion.div
                            key={card.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="glass-card p-5"
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center`}>
                                    <card.icon className={`w-5 h-5 ${card.color}`} />
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">{card.label}</p>
                                    <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* Weak Areas */}
                {stats?.weakAreas && (
                    <div className="glass-card p-6 mb-8">
                        <h3 className="text-white font-semibold mb-4">System-Wide Weak Areas</h3>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {[
                                { label: 'Facial Avg', score: Math.round(stats.weakAreas.avgFacial) },
                                { label: 'Posture Avg', score: Math.round(stats.weakAreas.avgPosture) },
                                { label: 'Voice Avg', score: Math.round(stats.weakAreas.avgVoice) },
                                { label: 'Answer Avg', score: Math.round(stats.weakAreas.avgAnswer) },
                            ].map(area => (
                                <div key={area.label} className="text-center">
                                    <p className="text-xs text-gray-500 mb-1">{area.label}</p>
                                    <p className={`text-xl font-bold ${area.score >= 70 ? 'text-green-400' :
                                            area.score >= 50 ? 'text-yellow-400' :
                                                'text-red-400'
                                        }`}>{area.score}/100</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Recent Activity */}
                <div className="glass-card overflow-hidden">
                    <div className="p-5 border-b border-white/10">
                        <h3 className="text-white font-semibold">Recent Activity</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-white/10">
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">User</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Type</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Status</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(stats?.recentInterviews || []).map((interview) => (
                                    <tr key={interview._id} className="border-b border-white/5 hover:bg-white/[0.03]">
                                        <td className="px-5 py-3 text-sm text-gray-300">{interview.userId?.name || 'Unknown'}</td>
                                        <td className="px-5 py-3 text-sm text-gray-300">{interview.type}</td>
                                        <td className="px-5 py-3">
                                            <span className={`badge ${interview.status === 'completed' ? 'badge-green' :
                                                    interview.status === 'in-progress' ? 'badge-yellow' :
                                                        'badge-red'
                                                }`}>
                                                {interview.status}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-sm text-gray-500">
                                            {new Date(interview.createdAt).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default AdminDashboard;
