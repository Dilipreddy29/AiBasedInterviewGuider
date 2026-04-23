import { motion } from 'framer-motion';

const FeedbackCard = ({ category, message, score, delay = 0 }) => {
    const icons = {
        facial: '🎭',
        posture: '🧍',
        voice: '🎤',
        answer: '📝',
        overall: '⭐'
    };

    const titles = {
        facial: 'Facial Confidence',
        posture: 'Body Posture',
        voice: 'Voice & Communication',
        answer: 'Answer Quality',
        overall: 'Overall Performance'
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay }}
            className="glass-card p-5 hover:bg-white/[0.07] transition-colors duration-300"
        >
            <div className="flex items-start gap-4">
                <div className="text-2xl mt-0.5">{icons[category] || '📊'}</div>
                <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                        <h4 className="text-white font-semibold">{titles[category] || category}</h4>
                        {score !== undefined && (
                            <span className={`text-sm font-bold ${score >= 80 ? 'text-green-400' :
                                    score >= 60 ? 'text-blue-400' :
                                        score >= 40 ? 'text-yellow-400' :
                                            'text-red-400'
                                }`}>
                                {score}/100
                            </span>
                        )}
                    </div>
                    <p className="text-gray-400 text-sm leading-relaxed">{message}</p>
                </div>
            </div>
        </motion.div>
    );
};

export default FeedbackCard;
