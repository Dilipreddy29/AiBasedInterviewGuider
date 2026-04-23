import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';

const NoFeedbackGenerated = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const resultId = searchParams.get('id');
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetry = () => {
        setIsRetrying(true);
        toast.info('Redirecting to dashboard to start a new interview...');
        setTimeout(() => {
            navigate('/select-interview');
        }, 1500);
    };

    const handleViewDashboard = () => {
        navigate('/dashboard');
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-6">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="max-w-2xl w-full"
            >
                <div className="bg-gradient-to-br from-red-900/20 to-red-900/10 border border-red-500/30 rounded-3xl p-12 text-center backdrop-blur-xl">
                    {/* Icon */}
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.2, type: 'spring', damping: 15 }}
                        className="mb-8"
                    >
                        <div className="text-8xl mb-4">🚨</div>
                        <div className="w-24 h-1 bg-gradient-to-r from-red-500 to-transparent mx-auto rounded-full" />
                    </motion.div>

                    {/* Title */}
                    <motion.h1
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="text-5xl font-bold text-white mb-4"
                    >
                        Interview Interrupted
                    </motion.h1>

                    {/* Subtitle */}
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="text-xl text-gray-300 mb-8"
                    >
                        No Feedback Generated
                    </motion.p>

                    {/* Description Box */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="bg-red-500/10 border border-red-500/30 rounded-2xl p-8 mb-10"
                    >
                        <p className="text-gray-200 text-lg leading-relaxed">
                            Your interview was <span className="text-red-400 font-semibold">auto-submitted</span> because 
                            you moved <span className="text-red-400 font-semibold">out of the camera frame</span> during the answering phase.
                        </p>
                        <p className="text-gray-300 text-base mt-4 italic">
                            To ensure fair evaluation, please stay within the camera frame throughout the entire interview.
                        </p>
                    </motion.div>

                    {/* Key Points */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.6 }}
                        className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10"
                    >
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
                            <div className="text-2xl mb-2">📷</div>
                            <p className="text-sm text-gray-300">
                                Keep your face within the camera frame at all times
                            </p>
                        </div>
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
                            <div className="text-2xl mb-2">⏱️</div>
                            <p className="text-sm text-gray-300">
                                You have 60 seconds to answer each question
                            </p>
                        </div>
                    </motion.div>

                    {/* Warning Banner */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.7 }}
                        className="bg-amber-900/20 border border-amber-500/30 rounded-xl p-4 mb-10"
                    >
                        <p className="text-amber-200 text-sm">
                            ⚠️ <span className="font-semibold">Note:</span> If you move out of frame for more than 5 seconds, 
                            the interview will auto-submit and no feedback will be generated. Please ensure you have a stable 
                            setup before starting the interview.
                        </p>
                    </motion.div>

                    {/* Action Buttons */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.8 }}
                        className="flex flex-col sm:flex-row gap-4 justify-center"
                    >
                        <button
                            onClick={handleRetry}
                            disabled={isRetrying}
                            className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 ${
                                isRetrying
                                    ? 'bg-green-600 text-white cursor-wait opacity-75'
                                    : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:shadow-lg hover:shadow-green-500/50 active:scale-95'
                            }`}
                        >
                            {isRetrying ? '🔄 Retrying...' : '🔄 Retry Interview'}
                        </button>
                        <button
                            onClick={handleViewDashboard}
                            className="px-8 py-4 rounded-xl font-semibold text-lg bg-gray-700 text-white hover:bg-gray-600 transition-all duration-300 active:scale-95"
                        >
                            📊 View Dashboard
                        </button>
                    </motion.div>

                    {/* Footer Info */}
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.9 }}
                        className="text-gray-400 text-sm mt-8"
                    >
                        Result ID: <span className="font-mono text-gray-300">{resultId || 'N/A'}</span>
                    </motion.p>
                </div>
            </motion.div>
        </div>
    );
};

export default NoFeedbackGenerated;
