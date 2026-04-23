import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
    AcademicCapIcon,
    ChartBarIcon,
    VideoCameraIcon,
    SparklesIcon,
    ShieldCheckIcon,
    CpuChipIcon
} from '@heroicons/react/24/outline';

const features = [
    {
        icon: VideoCameraIcon,
        title: 'Live Video Analysis',
        desc: 'Real-time facial expression and posture tracking during your interview.'
    },
    {
        icon: CpuChipIcon,
        title: 'AI-Powered Scoring',
        desc: 'Whisper STT + Gemini AI evaluate your answers for relevance and depth.'
    },
    {
        icon: ChartBarIcon,
        title: 'Detailed Analytics',
        desc: 'Track progress with interactive charts and per-question breakdowns.'
    },
    {
        icon: SparklesIcon,
        title: 'Voice Analysis',
        desc: 'Real-time speech pace, pitch, and filler word detection.'
    },
    {
        icon: ShieldCheckIcon,
        title: 'Posture Coaching',
        desc: 'MediaPipe-powered body alignment scoring and feedback.'
    },
    {
        icon: AcademicCapIcon,
        title: 'Smart Questions',
        desc: 'Curated question bank across HR, Technical, and Communication categories.'
    }
];

const Home = () => {
    const { isAuthenticated, isAdmin } = useAuth();

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="relative overflow-hidden py-20 lg:py-32">
                {/* Background gradient orbs */}
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium mb-6">
                            <SparklesIcon className="w-4 h-4" />
                            AI-Powered Interview Practice
                        </span>

                        <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold text-white mb-6 leading-tight">
                            Master Your
                            <span className="gradient-text block">Interview Skills</span>
                        </h1>

                        <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
                            Practice with real-time AI feedback on your facial expressions, body posture,
                            voice tone, and answer quality. Get scored and improve with every attempt.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                            {isAuthenticated ? (
                                <>
                                    <Link
                                        to={isAdmin ? '/admin' : '/select-interview'}
                                        className="gradient-btn text-lg px-8 py-4"
                                    >
                                        {isAdmin ? 'Admin Dashboard' : 'Start Interview'}
                                    </Link>
                                    {!isAdmin && (
                                        <Link to="/dashboard" className="px-8 py-4 rounded-xl border border-white/20 text-white hover:bg-white/5 transition-all font-semibold">
                                            View Dashboard
                                        </Link>
                                    )}
                                </>
                            ) : (
                                <>
                                    <Link to="/register" className="gradient-btn text-lg px-8 py-4">
                                        Get Started Free
                                    </Link>
                                    <Link to="/login" className="px-8 py-4 rounded-xl border border-white/20 text-white hover:bg-white/5 transition-all font-semibold">
                                        Sign In
                                    </Link>
                                </>
                            )}
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Features Grid */}
            <section className="py-20 relative">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        className="text-center mb-16"
                    >
                        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                            Comprehensive AI Analysis
                        </h2>
                        <p className="text-gray-400 max-w-xl mx-auto">
                            Five AI models work together to give you the most accurate interview feedback possible.
                        </p>
                    </motion.div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {features.map((feature, index) => (
                            <motion.div
                                key={feature.title}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.1 }}
                                className="glass-card p-6 hover:bg-white/[0.07] transition-all duration-300 group cursor-default"
                            >
                                <feature.icon className="w-10 h-10 text-blue-400 mb-4 group-hover:text-purple-400 transition-colors" />
                                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                                <p className="text-gray-400 text-sm">{feature.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-20">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="glass-card p-12 text-center bg-gradient-to-br from-blue-500/10 to-purple-500/10">
                        <h2 className="text-3xl font-bold text-white mb-4">Ready to Ace Your Interview?</h2>
                        <p className="text-gray-400 mb-8">Join thousands of candidates who improved their interview skills with AI feedback.</p>
                        <Link to={isAuthenticated ? '/select-interview' : '/register'} className="gradient-btn text-lg px-8 py-4">
                            {isAuthenticated ? 'Practice Now' : 'Create Free Account'}
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;
