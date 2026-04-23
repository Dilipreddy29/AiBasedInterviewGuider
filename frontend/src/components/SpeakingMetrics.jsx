import { motion } from 'framer-motion';

const SpeakingMetrics = ({ metrics = {}, signals = {} }) => {
    // Merge metrics from multiple sources
    const mergedMetrics = {
        wpm: metrics.wpm || signals.wpm || 0,
        fillerWords: metrics.fillerWords || signals.filler_count || 0,
        pitchVariance: metrics.pitchVariance || signals.pitch_variance || 0,
        pauseDuration: metrics.pauseDuration || signals.pause_duration || 0,
        confidenceScore: metrics.confidenceScore || 0
    };

    // Helper to render progress bar
    const renderBar = (value, max, optimal) => {
        const percentage = (value / max) * 100;
        const isGood = Math.abs(value - optimal) < max * 0.15;
        
        return (
            <div className="w-full">
                <div className="flex items-center justify-between mb-2">
                    <span className={`text-lg font-bold ${
                        isGood ? 'text-green-400' : 'text-yellow-400'
                    }`}>
                        {value.toFixed(1)}
                    </span>
                    <span className="text-xs text-gray-500">Target: {optimal.toFixed(1)}</span>
                </div>
                <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(percentage, 100)}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        className={`h-full rounded-full ${isGood ? 'bg-green-500' : 'bg-yellow-500'}`}
                    />
                </div>
            </div>
        );
    };

    // Helper to get status
    const getStatus = (value, optimal, tolerance = 0.15) => {
        const diff = Math.abs(value - optimal) / optimal;
        if (diff < tolerance) return 'good';
        if (diff < tolerance * 2) return 'medium';
        return 'poor';
    };

     // Get suggestions based on metrics
     const getMetricSuggestion = () => {
         const issues = [];
         
         if (mergedMetrics.wpm < 70 || mergedMetrics.wpm > 180) {
             issues.push('adjusting your speaking pace');
         }
         if (mergedMetrics.fillerWords > 5) {
             issues.push('reducing filler words');
         }
         if (mergedMetrics.pitchVariance < 25) {
             issues.push('adding more vocal variety');
         }
         if (mergedMetrics.pauseDuration > 2) {
             issues.push('reducing long pauses');
         }

         if (issues.length === 0) {
             return 'Your speaking metrics are excellent! Focus on consistency across all questions.';
         }

         return `Focus on ${issues.join(', ')} for better delivery.`;
     };

    return (
        <div className="mb-8">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Speaking Metrics Dashboard</h2>
                <p className="text-sm text-gray-400">Technical analysis of your voice and delivery</p>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                 {/* WPM */}
                 <motion.div
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: 0 }}
                     className="glass-card p-5 border border-white/10"
                 >
                     <div className="flex items-center gap-2 mb-4">
                         <span className="text-2xl">🎤</span>
                         <h3 className="text-sm font-bold text-gray-300">Words Per Minute</h3>
                     </div>
                     {renderBar(mergedMetrics.wpm || 80, 220, 100)}
                     <p className="text-xs text-gray-400 mt-3">
                         {mergedMetrics.wpm < 70 ? '⚠️ Speaking too slow' : 
                          mergedMetrics.wpm > 180 ? '⚠️ Speaking too fast' : 
                          '✓ Good pace'}
                     </p>
                 </motion.div>

                {/* Filler Words */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="glass-card p-5 border border-white/10"
                >
                    <div className="flex items-center gap-2 mb-4">
                        <span className="text-2xl">💬</span>
                        <h3 className="text-sm font-bold text-gray-300">Filler Words</h3>
                    </div>
                    <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                            <span className={`text-lg font-bold ${
                                mergedMetrics.fillerWords < 5 ? 'text-green-400' : 'text-yellow-400'
                            }`}>
                                {mergedMetrics.fillerWords?.toFixed(1) || '0'}%
                            </span>
                            <span className="text-xs text-gray-500">Target: &lt;3%</span>
                        </div>
                        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min((mergedMetrics.fillerWords || 0) / 15 * 100, 100)}%` }}
                                transition={{ duration: 0.6 }}
                                className={`h-full rounded-full ${
                                    mergedMetrics.fillerWords < 5 ? 'bg-green-500' : 'bg-yellow-500'
                                }`}
                            />
                        </div>
                    </div>
                    <p className="text-xs text-gray-400">
                        {mergedMetrics.fillerWords > 8 ? '⚠️ Too many fillers' : 
                         mergedMetrics.fillerWords > 5 ? '⚠️ Reduce slightly' : 
                         '✓ Good control'}
                    </p>
                </motion.div>

                 {/* Pitch Variation */}
                 <motion.div
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: 0.2 }}
                     className="glass-card p-5 border border-white/10"
                 >
                     <div className="flex items-center gap-2 mb-4">
                         <span className="text-2xl">📈</span>
                         <h3 className="text-sm font-bold text-gray-300">Pitch Variation</h3>
                     </div>
                     {renderBar(mergedMetrics.pitchVariance || 45, 100, 40)}
                     <p className="text-xs text-gray-400 mt-3">
                         {mergedMetrics.pitchVariance < 20 ? '⚠️ Too monotone' : 
                          mergedMetrics.pitchVariance > 60 ? '✓ Great variety' : 
                          '✓ Good variety'}
                     </p>
                 </motion.div>
            </div>

            {/* Overall Suggestion */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="p-4 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/20 rounded-lg"
            >
                <p className="text-sm text-blue-400">
                    <strong>💡 Voice Coaching:</strong> {getMetricSuggestion()}
                </p>
            </motion.div>

            {/* Technical Details */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-4 p-4 bg-white/5 border border-white/10 rounded-lg"
            >
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Additional Metrics</p>
                <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                        <p className="text-gray-500">Avg Pause Duration</p>
                        <p className="text-gray-200 font-semibold">{mergedMetrics.pauseDuration?.toFixed(2) || '—'}s</p>
                    </div>
                    <div>
                        <p className="text-gray-500">Confidence Score</p>
                        <p className="text-gray-200 font-semibold">{Math.round(mergedMetrics.confidenceScore) || '—'}/100</p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default SpeakingMetrics;
