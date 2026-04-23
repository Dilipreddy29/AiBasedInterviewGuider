import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { useState } from 'react';
import {
    Bars3Icon,
    XMarkIcon,
    UserCircleIcon,
    ArrowRightOnRectangleIcon,
    HomeIcon,
    AcademicCapIcon,
    ChartBarIcon,
    Cog6ToothIcon
} from '@heroicons/react/24/outline';

const Navbar = () => {
    const { user, logout, isAuthenticated, isAdmin } = useAuth();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const candidateLinks = [
        { to: '/', label: 'Home', icon: HomeIcon },
        { to: '/select-interview', label: 'Start Interview', icon: AcademicCapIcon },
        { to: '/dashboard', label: 'Dashboard', icon: ChartBarIcon },
    ];

    const adminLinks = [
        { to: '/admin', label: 'Dashboard', icon: ChartBarIcon },
        { to: '/admin/questions', label: 'Questions', icon: AcademicCapIcon },
        { to: '/admin/users', label: 'Users', icon: UserCircleIcon },
        { to: '/admin/reports', label: 'Reports', icon: Cog6ToothIcon },
    ];

    const links = isAdmin ? adminLinks : candidateLinks;

    return (
        <nav className="sticky top-0 z-50 bg-[#0B0B0F]/80 backdrop-blur-xl border-b border-gold-accent/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 group">
                        <div className="w-8 h-8 bg-gold-accent rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(198,167,105,0.4)]">
                            <span className="text-black font-bold text-sm">AI</span>
                        </div>
                        <span className="text-lg font-bold text-white group-hover:text-gold-accent transition-colors">
                            Interview Guider
                        </span>
                    </Link>

                    {/* Desktop Links */}
                    {isAuthenticated && (
                        <div className="hidden md:flex items-center gap-1">
                            {links.map(({ to, label, icon: Icon }) => (
                                <Link
                                    key={to}
                                    to={to}
                                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm nav-link hover:bg-white/5"
                                >
                                    <Icon className="w-4 h-4" />
                                    {label}
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Right Section */}
                    <div className="hidden md:flex items-center gap-3">
                        {isAuthenticated ? (
                            <>
                                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gold-accent/5 border border-gold-accent/20">
                                    <UserCircleIcon className="w-5 h-5 text-gold-accent" />
                                    <span className="text-sm text-gray-300">{user?.name}</span>
                                    <span className={`badge text-[10px] ${isAdmin ? 'bg-red-500/20 text-red-400' : 'badge-gold'}`}>
                                        {user?.role}
                                    </span>
                                </div>
                                <button onClick={handleLogout} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors">
                                    <ArrowRightOnRectangleIcon className="w-4 h-4" />
                                    Logout
                                </button>
                            </>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Link to="/login" className="px-4 py-2 rounded-lg text-sm nav-link hover:bg-white/5">
                                    Login
                                </Link>
                                <Link to="/register" className="gold-btn text-sm !py-2 !px-4">
                                    Sign Up
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Mobile Menu Button */}
                    <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden p-2 text-gray-400 hover:text-white">
                        {mobileOpen ? <XMarkIcon className="w-6 h-6" /> : <Bars3Icon className="w-6 h-6" />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            {mobileOpen && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="md:hidden border-t border-gold-accent/10 bg-[#0B0B0F]/95 backdrop-blur-xl"
                >
                    <div className="px-4 py-4 space-y-2">
                        {isAuthenticated ? (
                            <>
                                {links.map(({ to, label, icon: Icon }) => (
                                    <Link
                                        key={to}
                                        to={to}
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm nav-link hover:bg-white/5"
                                    >
                                        <Icon className="w-5 h-5" />
                                        {label}
                                    </Link>
                                ))}
                                <hr className="border-white/10 my-2" />
                                <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-500/10">
                                    <ArrowRightOnRectangleIcon className="w-5 h-5" />
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-lg text-sm nav-link hover:bg-white/5">
                                    Login
                                </Link>
                                <Link to="/register" onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-lg text-sm gold-btn text-center !rounded-xl">
                                    Sign Up
                                </Link>
                            </>
                        )}
                    </div>
                </motion.div>
            )}
        </nav>
    );
};

export default Navbar;
