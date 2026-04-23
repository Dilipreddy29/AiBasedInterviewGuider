import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';
import API from '../../api/axios';
import { toast } from 'react-toastify';

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const SystemReports = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchStats(); }, []);

    const fetchStats = async () => {
        try {
            const { data } = await API.get('/admin/reports');
            setStats(data);
        } catch (error) {
            console.error('Error fetching reports:', error);
        } finally {
            setLoading(false);
        }
    };

    const exportCSV = () => {
        if (!stats) return;
        const headers = 'Metric,Value\n';
        const rows = [
            `Total Users,${stats.totalUsers}`,
            `Total Interviews,${stats.totalInterviews}`,
            `Completed Interviews,${stats.completedInterviews}`,
            `Average Score,${stats.avgScore}`,
            `Avg Facial Score,${Math.round(stats.weakAreas?.avgFacial || 0)}`,
            `Avg Posture Score,${Math.round(stats.weakAreas?.avgPosture || 0)}`,
            `Avg Voice Score,${Math.round(stats.weakAreas?.avgVoice || 0)}`,
            `Avg Answer Score,${Math.round(stats.weakAreas?.avgAnswer || 0)}`
        ].join('\n');

        const blob = new Blob([headers + rows], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'interview-guider-report.csv';
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Report exported as CSV');
    };

    if (loading) {
        return <div className="page-container"><div className="skeleton h-96 rounded-2xl" /></div>;
    }

    // Interviews per day chart
    const barData = {
        labels: (stats?.interviewsPerDay || []).map(d => d._id),
        datasets: [{
            label: 'Interviews',
            data: (stats?.interviewsPerDay || []).map(d => d.count),
            backgroundColor: 'rgba(59, 130, 246, 0.6)',
            borderColor: '#3b82f6',
            borderWidth: 1,
            borderRadius: 6
        }]
    };

    const barOptions = {
        responsive: true,
        plugins: {
            legend: { labels: { color: '#94a3b8' } },
            tooltip: { backgroundColor: '#1e293b', titleColor: '#fff', bodyColor: '#94a3b8' }
        },
        scales: {
            x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.05)' } },
            y: { ticks: { color: '#64748b', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.05)' }, beginAtZero: true }
        }
    };

    // Score distribution
    const distLabels = ['0-39', '40-59', '60-79', '80-100'];
    const distData = {
        labels: distLabels,
        datasets: [{
            label: 'Candidates',
            data: (stats?.scoreDistribution || []).map(d => d.count),
            backgroundColor: ['rgba(239,68,68,0.6)', 'rgba(234,179,8,0.6)', 'rgba(59,130,246,0.6)', 'rgba(34,197,94,0.6)'],
            borderWidth: 0,
            borderRadius: 6
        }]
    };

    return (
        <div className="page-container">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
                    <h1 className="text-3xl font-bold text-white">System Reports</h1>
                    <button onClick={exportCSV} className="gradient-btn mt-4 sm:mt-0">
                        Export to CSV
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                    {/* Interviews per day */}
                    <div className="glass-card p-6">
                        <h3 className="text-white font-semibold mb-4">Interviews Per Day (Last 30 Days)</h3>
                        {(stats?.interviewsPerDay || []).length > 0 ? (
                            <Bar data={barData} options={barOptions} />
                        ) : (
                            <p className="text-gray-500 text-center py-8">No data available yet</p>
                        )}
                    </div>

                    {/* Score distribution */}
                    <div className="glass-card p-6">
                        <h3 className="text-white font-semibold mb-4">Score Distribution</h3>
                        {(stats?.scoreDistribution || []).length > 0 ? (
                            <Bar data={distData} options={barOptions} />
                        ) : (
                            <p className="text-gray-500 text-center py-8">No data available yet</p>
                        )}
                    </div>
                </div>

                {/* Most Common Weak Areas */}
                <div className="glass-card p-6">
                    <h3 className="text-white font-semibold mb-4">Most Common Weak Areas</h3>
                    {stats?.weakAreas ? (
                        <div className="space-y-4">
                            {[
                                { label: 'Facial Confidence', score: Math.round(stats.weakAreas.avgFacial), icon: '🎭' },
                                { label: 'Posture', score: Math.round(stats.weakAreas.avgPosture), icon: '🧍' },
                                { label: 'Voice', score: Math.round(stats.weakAreas.avgVoice), icon: '🎤' },
                                { label: 'Answer Quality', score: Math.round(stats.weakAreas.avgAnswer), icon: '📝' },
                            ]
                                .sort((a, b) => a.score - b.score)
                                .map(area => (
                                    <div key={area.label} className="flex items-center gap-4">
                                        <span className="text-2xl">{area.icon}</span>
                                        <div className="flex-1">
                                            <div className="flex justify-between mb-1">
                                                <span className="text-sm text-gray-300">{area.label}</span>
                                                <span className={`text-sm font-bold ${area.score >= 70 ? 'text-green-400' :
                                                        area.score >= 50 ? 'text-yellow-400' :
                                                            'text-red-400'
                                                    }`}>{area.score}/100</span>
                                            </div>
                                            <div className="w-full bg-white/10 rounded-full h-2">
                                                <div
                                                    className={`h-full rounded-full ${area.score >= 70 ? 'bg-green-500' :
                                                            area.score >= 50 ? 'bg-yellow-500' :
                                                                'bg-red-500'
                                                        }`}
                                                    style={{ width: `${area.score}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                        </div>
                    ) : (
                        <p className="text-gray-500 text-center py-8">No data available yet</p>
                    )}
                </div>
            </motion.div>
        </div>
    );
};

export default SystemReports;
