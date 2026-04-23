import { motion } from 'framer-motion';
import MiniChart from '../common/MiniChart';

/**
 * BehavioralAnalytics Component
 * Displays 5 mini-charts showing interview behavior patterns
 * Tracks: WPM over time, filler words, pause timing, pitch variation, confidence trend
 */
const BehavioralAnalytics = ({ analytics = {} }) => {
    // Mock data - in real app, this would come from voice analysis
    const generateMockData = () => {
        return {
            wpmData: [
                { name: 'Q1', value: 145 },
                { name: 'Q2', value: 138 },
                { name: 'Q3', value: 152 },
                { name: 'Q4', value: 148 },
                { name: 'Q5', value: 155 }
            ],
            fillerWordsData: [
                { name: 'Q1', value: 8 },
                { name: 'Q2', value: 6 },
                { name: 'Q3', value: 4 },
                { name: 'Q4', value: 3 },
                { name: 'Q5', value: 2 }
            ],
            pauseTimingData: [
                { name: 'Q1', value: 1.2 },
                { name: 'Q2', value: 0.9 },
                { name: 'Q3', value: 1.5 },
                { name: 'Q4', value: 1.1 },
                { name: 'Q5', value: 1.3 }
            ],
            pitchVariationData: [
                { name: 'Q1', value: 65 },
                { name: 'Q2', value: 70 },
                { name: 'Q3', value: 72 },
                { name: 'Q4', value: 68 },
                { name: 'Q5', value: 75 }
            ],
            confidenceTrendData: [
                { name: 'Q1', value: 65 },
                { name: 'Q2', value: 68 },
                { name: 'Q3', value: 72 },
                { name: 'Q4', value: 70 },
                { name: 'Q5', value: 75 }
            ]
        };
    };

    const data = analytics?.data || generateMockData();

    const insights = [
        {
            title: 'Words Per Minute',
            subtitle: 'Speaking pace consistency',
            data: data.wpmData,
            dataKey: 'value',
            xAxisKey: 'name',
            type: 'line',
            color: '#3b82f6',
            tip: 'Optimal: 120-150 WPM. You\'re averaging 147 WPM - great pace!'
        },
        {
            title: 'Filler Words',
            subtitle: 'Reducing "um", "uh", "like"',
            data: data.fillerWordsData,
            dataKey: 'value',
            xAxisKey: 'name',
            type: 'bar',
            color: '#ef4444',
            tip: 'Trend is improving! You went from 8 to 2 fillers - keep it up!'
        },
        {
            title: 'Pause Timing',
            subtitle: 'Strategic silence (seconds)',
            data: data.pauseTimingData,
            dataKey: 'value',
            xAxisKey: 'name',
            type: 'line',
            color: '#f59e0b',
            tip: 'Optimal: 1-2 seconds. Your pauses look natural and confident.'
        },
        {
            title: 'Pitch Variation',
            subtitle: 'Vocal modulation (Hz)',
            data: data.pitchVariationData,
            dataKey: 'value',
            xAxisKey: 'name',
            type: 'area',
            color: '#8b5cf6',
            tip: 'Higher variation = more engaging. Your trend is positive!'
        },
        {
            title: 'Confidence Trend',
            subtitle: 'Overall interview confidence arc',
            data: data.confidenceTrendData,
            dataKey: 'value',
            xAxisKey: 'name',
            type: 'area',
            color: '#10b981',
            tip: 'Great improvement arc! You got stronger as the interview progressed.'
        }
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mb-8 space-y-6"
        >
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Behavioral Analytics</h2>
                <p className="text-sm text-gray-400">Voice & Confidence Patterns Across Questions</p>
            </div>

            {/* Charts Grid - Responsive */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {insights.map((insight, idx) => (
                    <motion.div
                        key={insight.title}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.6 + idx * 0.05 }}
                    >
                        <div className="space-y-3">
                            <MiniChart
                                type={insight.type}
                                data={insight.data}
                                dataKey={insight.dataKey}
                                xAxisKey={insight.xAxisKey}
                                title={insight.title}
                                subtitle={insight.subtitle}
                                color={insight.color}
                                height={200}
                            />
                            {/* Inline Tip */}
                            <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                                <p className="text-xs text-blue-300 flex items-start gap-2">
                                    <span className="text-sm mt-0.5">💡</span>
                                    <span>{insight.tip}</span>
                                </p>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Summary Insights */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6 border-t border-white/10"
            >
                <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                    <p className="text-sm font-semibold text-green-300 mb-2">✨ What You're Doing Well</p>
                    <ul className="text-sm text-green-200 space-y-1 list-disc list-inside">
                        <li>Consistent speaking pace (147 WPM average)</li>
                        <li>Reducing filler words over time</li>
                        <li>Getting more confident as interview progresses</li>
                    </ul>
                </div>

                <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                    <p className="text-sm font-semibold text-yellow-300 mb-2">⚡ Quick Wins Available</p>
                    <ul className="text-sm text-yellow-200 space-y-1 list-disc list-inside">
                        <li>Add more pitch variation in first 2 questions</li>
                        <li>Slow down slightly when discussing complex topics (Q2)</li>
                        <li>Maintain confidence momentum you built by Q5</li>
                    </ul>
                </div>
            </motion.div>
        </motion.div>
    );
};

export default BehavioralAnalytics;
