import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { exportDetailedPDF, exportDashboardPDF } from '../../utils/pdfExport';

/**
 * Enhanced PDF Export Button
 * Allows exporting dashboard as PDF with multiple format options
 * Fully accessible with keyboard navigation and ARIA support
 */
const PDFExportButtonEnhanced = ({ 
    score, 
    interviewType = 'Interview',
    dashboardData,
    result
}) => {
    const [isExporting, setIsExporting] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [exportType, setExportType] = useState('detailed');
    const buttonRef = useRef(null);
    const menuRef = useRef(null);
    const firstMenuItemRef = useRef(null);

    // Handle keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!showMenu) return;

            if (e.key === 'Escape') {
                e.preventDefault();
                setShowMenu(false);
                buttonRef.current?.focus();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                firstMenuItemRef.current?.focus();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                // Focus last menu item (would need to ref last item for multi-item menus)
                firstMenuItemRef.current?.focus();
            }
        };

        if (showMenu) {
            document.addEventListener('keydown', handleKeyDown);
            return () => document.removeEventListener('keydown', handleKeyDown);
        }
    }, [showMenu]);

    const handleExport = async (type = 'detailed') => {
        try {
            setIsExporting(true);
            const timestamp = new Date().toISOString().split('T')[0];
            const filename = `Interview-${interviewType}-${timestamp}.pdf`;

            if (type === 'detailed') {
                await exportDetailedPDF(dashboardData, result, filename);
            } else {
                await exportDashboardPDF(dashboardData, filename);
            }

            // Show success notification
            setShowMenu(false);
            // Could add toast notification here
        } catch (error) {
            console.error('PDF export failed:', error);
            // Could add error toast notification here
            alert('Failed to generate PDF: ' + error.message);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="relative">
            {/* Main Button */}
            <motion.button
                ref={buttonRef}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowMenu(!showMenu)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setShowMenu(!showMenu);
                    } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setShowMenu(true);
                        setTimeout(() => firstMenuItemRef.current?.focus(), 0);
                    }
                }}
                disabled={isExporting}
                aria-haspopup="menu"
                aria-expanded={showMenu}
                aria-label="Export interview feedback as PDF"
                className="px-6 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-gray-950 flex items-center gap-2"
            >
                {isExporting ? (
                    <>
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity }}
                            className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                            aria-hidden="true"
                        />
                        <span>Generating...</span>
                    </>
                ) : (
                    <>
                        <span aria-hidden="true">📄</span>
                        <span>Export PDF</span>
                        <span className="text-xs ml-1" aria-hidden="true">▼</span>
                    </>
                )}
            </motion.button>

            {/* Dropdown Menu */}
            {showMenu && !isExporting && (
                <motion.div
                    ref={menuRef}
                    role="menu"
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    className="absolute top-full left-0 mt-2 w-56 rounded-lg bg-gray-900 border border-white/20 shadow-xl overflow-hidden z-50"
                >
                    {/* Detailed Report Option */}
                    <motion.button
                        ref={firstMenuItemRef}
                        role="menuitem"
                        whileHover={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
                        onClick={() => {
                            handleExport('detailed');
                            setExportType('detailed');
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleExport('detailed');
                                setExportType('detailed');
                            } else if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                // Focus next menu item if exists
                            }
                        }}
                        className="w-full px-4 py-3 text-left flex items-start gap-3 border-b border-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
                        aria-label="Export as Structured Report - Compact, formatted PDF with key insights and priorities"
                    >
                        <div className="text-xl mt-1" aria-hidden="true">📋</div>
                        <div>
                            <p className="font-semibold text-white text-sm">Structured Report</p>
                            <p className="text-xs text-gray-400 mt-1">Compact, formatted PDF with key insights and priorities</p>
                        </div>
                    </motion.button>

                    {/* Full Dashboard Screenshot Option */}
                    <motion.button
                        role="menuitem"
                        whileHover={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
                        onClick={() => {
                            handleExport('screenshot');
                            setExportType('screenshot');
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleExport('screenshot');
                                setExportType('screenshot');
                            } else if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                firstMenuItemRef.current?.focus();
                            }
                        }}
                        className="w-full px-4 py-3 text-left flex items-start gap-3 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
                        aria-label="Export as Full Dashboard - Complete screenshot of the entire dashboard and charts"
                    >
                        <div className="text-xl mt-1" aria-hidden="true">🖼️</div>
                        <div>
                            <p className="font-semibold text-white text-sm">Full Dashboard</p>
                            <p className="text-xs text-gray-400 mt-1">Complete screenshot of the entire dashboard and charts</p>
                        </div>
                    </motion.button>

                    {/* Info Footer */}
                    <div className="px-4 py-2 bg-white/5 border-t border-white/10 text-xs text-gray-400" role="status">
                        💡 Tip: Structured report is best for sharing with recruiters
                    </div>
                </motion.div>
            )}

            {/* Overlay to close menu */}
            {showMenu && (
                <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowMenu(false)}
                    aria-hidden="true"
                />
            )}
        </div>
    );
};

export default PDFExportButtonEnhanced;
