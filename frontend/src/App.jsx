import { lazy, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Lazy-loaded Pages
const Home            = lazy(() => import('./pages/Home'));
const Login           = lazy(() => import('./pages/Login'));
const Register        = lazy(() => import('./pages/Register'));
const SelectInterview = lazy(() => import('./pages/SelectInterview'));
const Instructions    = lazy(() => import('./pages/Instructions'));
const InterviewRoom   = lazy(() => import('./pages/InterviewRoom'));
const Feedback        = lazy(() => import('./pages/Feedback'));
const Dashboard       = lazy(() => import('./pages/Dashboard'));

// Lazy-loaded Admin Pages
const AdminDashboard  = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageQuestions = lazy(() => import('./pages/admin/ManageQuestions'));
const ManageUsers     = lazy(() => import('./pages/admin/ManageUsers'));
const SystemReports   = lazy(() => import('./pages/admin/SystemReports'));

// Fallback Loader
const Fallback = () => (
    <div className="h-screen flex items-center justify-center bg-[#0B0B0F]">
        <div className="w-10 h-10 border-4 border-gold-accent/30 border-t-gold-accent rounded-full animate-spin" />
    </div>
);

// Routes that should NOT show the Navbar (full-screen interview)
const FULL_SCREEN_ROUTES = ['/interview'];

function App() {
    const location = useLocation();
    const isFullScreen = FULL_SCREEN_ROUTES.some(r => location.pathname.startsWith(r));

    return (
        <div className={isFullScreen ? 'h-screen overflow-hidden bg-[#0B0B0F]' : 'min-h-screen bg-[#0B0B0F]'}>
            {!isFullScreen && <Navbar />}
            <Suspense fallback={<Fallback />}>
                <Routes>
                    {/* Public Routes */}
                    <Route path="/"         element={<Home />} />
                    <Route path="/login"    element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* Candidate Routes */}
                    <Route path="/select-interview" element={
                        <ProtectedRoute allowedRoles={['candidate']}><SelectInterview /></ProtectedRoute>
                    } />
                    <Route path="/instructions" element={
                        <ProtectedRoute allowedRoles={['candidate']}><Instructions /></ProtectedRoute>
                    } />
                    <Route path="/interview" element={
                        <ProtectedRoute allowedRoles={['candidate']}><InterviewRoom /></ProtectedRoute>
                    } />
                    <Route path="/feedback" element={
                        <ProtectedRoute allowedRoles={['candidate']}><Feedback /></ProtectedRoute>
                    } />
                    <Route path="/dashboard" element={
                        <ProtectedRoute allowedRoles={['candidate']}><Dashboard /></ProtectedRoute>
                    } />

                    {/* Admin Routes */}
                    <Route path="/admin" element={
                        <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>
                    } />
                    <Route path="/admin/questions" element={
                        <ProtectedRoute allowedRoles={['admin']}><ManageQuestions /></ProtectedRoute>
                    } />
                    <Route path="/admin/users" element={
                        <ProtectedRoute allowedRoles={['admin']}><ManageUsers /></ProtectedRoute>
                    } />
                    <Route path="/admin/reports" element={
                        <ProtectedRoute allowedRoles={['admin']}><SystemReports /></ProtectedRoute>
                    } />

                    {/* Catch-all */}
                    <Route path="*" element={
                        <div className="min-h-screen flex items-center justify-center">
                            <div className="glass-card p-8 text-center">
                                <div className="text-6xl mb-4">🤖</div>
                                <h2 className="text-2xl font-bold text-white mb-2">Page Not Found</h2>
                                <p className="text-gray-400 mb-6">The page you're looking for doesn't exist.</p>
                                <a href="/" className="gradient-btn inline-block">Go Home</a>
                            </div>
                        </div>
                    } />
                </Routes>
            </Suspense>
        </div>
    );
}

export default App;
