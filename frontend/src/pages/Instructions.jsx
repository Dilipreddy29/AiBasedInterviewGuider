import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    VideoCameraIcon,
    MicrophoneIcon,
    ClockIcon,
    ExclamationTriangleIcon,
    CheckCircleIcon,
    ArrowRightIcon
} from '@heroicons/react/24/outline';

const instructions = [
    { icon: VideoCameraIcon, text: 'Allow camera and microphone access when prompted' },
    { icon: MicrophoneIcon, text: 'Speak clearly and at a natural pace' },
    { icon: ClockIcon, text: 'Each question has a 60-second time limit' },
    { icon: CheckCircleIcon, text: 'You can submit early by clicking "Submit Answer"' },
    { icon: ExclamationTriangleIcon, text: 'Sit upright, face the camera, and maintain good posture' }
];

const Instructions = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const config = location.state;

    if (!config) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#0B0B0F] gap-6">
                <div className="w-12 h-12 border-4 border-gold-accent/30 border-t-gold-accent rounded-full animate-spin" />
                <p className="text-gray-400 animate-pulse">Redirecting to interview setup...</p>
                {setTimeout(() => navigate('/select-interview'), 1500) && null}
            </div>
        );
    }

    useEffect(() => {
        // Proactively ask for permissions before showing the Let's Go screen
        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then(stream => {
                stream.getTracks().forEach(track => track.stop());
            })
            .catch(error => {
                console.error('Permission denied', error);
                // The InterviewRoom will handle showing the final error, or we can just let this happen
            });
    }, []);

    const handleStart = () => {
        navigate('/interview', { state: config });
    };

    return (
        <div className="page-container">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-2xl mx-auto"
            >
                <div className="text-center mb-10">
                    <h1 className="text-3xl font-bold text-white mb-2">Before You Begin</h1>
                    <p className="text-gray-400">Please read these instructions carefully</p>
                </div>

                {/* Interview Config Summary */}
                <div className="glass-card p-6 mb-8 bg-gold-accent/5 border-gold-accent/20">
                    <h3 className="text-sm text-gold-accent mb-3 font-medium uppercase tracking-wider">Your Interview Setup</h3>
                    <div className="grid grid-cols-4 gap-4">
                        <div>
                            <span className="text-xs text-gray-500">Type</span>
                            <p className="text-white font-semibold">{config.type}</p>
                        </div>
                        <div>
                            <span className="text-xs text-gray-500">Difficulty</span>
                            <p className="text-white font-semibold">{config.difficulty}</p>
                        </div>
                        <div>
                            <span className="text-xs text-gray-500">Role</span>
                            <p className="text-white font-semibold">{config.role || 'General'}</p>
                        </div>
                        <div>
                            <span className="text-xs text-gray-500">Questions</span>
                            <p className="text-white font-semibold">{config.questionCount || 7}</p>
                        </div>
                    </div>
                </div>

                {/* Instructions List */}
                <div className="space-y-4 mb-10">
                    {instructions.map((item, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="glass-card p-4 flex items-center gap-4"
                        >
                            <div className="w-10 h-10 rounded-lg bg-gold-accent/10 flex items-center justify-center flex-shrink-0">
                                <item.icon className="w-5 h-5 text-gold-accent" />
                            </div>
                            <span className="text-gray-300">{item.text}</span>
                        </motion.div>
                    ))}
                </div>

                {/* Warning */}
                <div className="glass-card p-4 mb-8 bg-yellow-500/5 border-yellow-500/20 flex items-start gap-3">
                    <ExclamationTriangleIcon className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                    <p className="text-yellow-300 text-sm">
                        Once you start, the interview cannot be paused. Make sure you're in a quiet environment
                        with good lighting.
                    </p>
                </div>

                <button
                    onClick={handleStart}
                    className="w-full gold-btn flex items-center justify-center gap-2 text-lg py-4"
                >
                    Start Interview
                    <ArrowRightIcon className="w-5 h-5" />
                </button>
            </motion.div>
        </div>
    );
};

export default Instructions;
