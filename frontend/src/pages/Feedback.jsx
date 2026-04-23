import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import API from '../api/axios';
import { HeroCard, ScoreBreakdown, PriorityRoadmap } from '../components/dashboard';
import PDFExportButtonEnhanced from '../components/dashboard/PDFExportButtonEnhanced';
import PerQuestionFeedback from '../components/PerQuestionFeedback';
import { transformDashboardData, getPerformanceLevel } from '../utils/dashboardDataTransform';
import NoFeedbackGenerated from './NoFeedbackGenerated';

const Feedback = () => {
    const [searchParams] = useSearchParams();
    const resultId = searchParams.get('id');
    const [result, setResult] = useState(null);
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchResult();
    }, [resultId]);

    const fetchResult = async () => {
        try {
            setLoading(true);
            setError(null);
            const { data } = await API.get(`/results/${resultId}`);
            setResult(data);
            
            // Transform data for dashboard components
            const transformed = transformDashboardData(data);
            setDashboardData(transformed);
        } catch (error) {
            console.error('Error fetching result:', error);
            setError(error.message || 'Failed to load interview feedback');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="page-container">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="skeleton h-36 rounded-2xl" />
                    ))}
                </div>
                <div className="skeleton h-20 rounded-2xl mb-8" />
                <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="skeleton h-24 rounded-2xl" />
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="page-container text-center space-y-6">
                <div className="text-6xl">⚠️</div>
                <h2 className="text-2xl font-bold text-white">Something went wrong</h2>
                <p className="text-gray-400">{error}</p>
                <Link to="/dashboard" className="gradient-btn inline-block">Go to Dashboard</Link>
            </div>
        );
    }

     if (!result || !dashboardData) {
         return (
             <div className="page-container text-center space-y-6">
                 <div className="text-6xl">❌</div>
                 <h2 className="text-2xl font-bold text-white">Result not found</h2>
                 <p className="text-gray-400">The interview result you're looking for doesn't exist</p>
                 <Link to="/dashboard" className="gradient-btn inline-block">Go to Dashboard</Link>
             </div>
         );
     }

     // Check if this is a "no feedback" result (e.g., out of frame)
     if (result?.scoreId?.noFeedback) {
         return <NoFeedbackGenerated />;
     }

    return (
        <div className="page-container">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-6xl mx-auto"
                role="main"
            >
                {/* Page Header */}
                <header className="mb-8">
                    <h1 className="text-4xl font-bold text-white">Interview Coaching Dashboard</h1>
                    <p className="text-gray-400 mt-2">AI-powered analysis to reach your peak performance</p>
                </header>

                {/* SECTION 1: Hero Card (Main Performance Overview) */}
                <section aria-label="Performance overview">
                    <HeroCard
                        score={dashboardData.heroCard.score}
                        performanceLevel={dashboardData.heroCard.performanceLevel}
                        maxScore={dashboardData.heroCard.maxScore}
                        targetScore={dashboardData.heroCard.targetScore}
                        categoryScores={dashboardData.heroCard.categoryScores}
                    />
                </section>

                {/* SECTION 3: Score Breakdown (All Metrics) */}
                <section aria-label="Score breakdown by category">
                    <ScoreBreakdown 
                        categoryScores={dashboardData.scoreBreakdown.categoryScores}
                        mlScores={dashboardData.scoreBreakdown.mlScores}
                    />
                </section>

                {/* SECTION 4: Priority Improvement Roadmap */}
                <section aria-label="Priority improvement roadmap">
                    <PriorityRoadmap
                        categoryScores={dashboardData.priorityRoadmap.categoryScores}
                        targetScore={dashboardData.priorityRoadmap.targetScore}
                    />
                </section>

                {/* SECTION 5: Per-Question Feedback */}
                <section aria-label="Question-by-question feedback">
                    <PerQuestionFeedback
                        perQuestionScores={result.scoreId?.perQuestionScores || []}
                    />
                </section>

                {/* Navigation */}
                <motion.nav
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="flex flex-wrap justify-center gap-4 mt-12 pt-8 border-t border-white/10"
                    aria-label="Feedback page actions"
                >
                    <PDFExportButtonEnhanced 
                        score={result.scoreId} 
                        interviewType={result?.interviewId?.type || 'Interview'}
                        dashboardData={dashboardData}
                        result={result}
                    />
                    <Link to="/dashboard" className="gradient-btn focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-gray-950 rounded-xl">
                        View Dashboard
                    </Link>
                    <Link to="/select-interview" className="px-6 py-3 rounded-xl border border-white/20 text-white hover:bg-white/5 transition-all font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-gray-950">
                        Practice Again
                    </Link>
                </motion.nav>
            </motion.div>
        </div>
    );
};

export default Feedback;
