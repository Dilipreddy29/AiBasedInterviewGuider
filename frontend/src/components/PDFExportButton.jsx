import { motion } from 'framer-motion';
import { generateFeedbackPDF } from '../utils/pdfExport';

const PDFExportButton = ({ score, interviewType = 'Interview', disabled = false }) => {
    const handleExport = async () => {
        try {
            await generateFeedbackPDF(score, interviewType);
        } catch (error) {
            console.error('Export failed:', error);
            alert('Failed to generate PDF. Please try again.');
        }
    };

    return (
        <motion.button
            onClick={handleExport}
            disabled={disabled}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:from-blue-600 hover:to-cyan-600 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all"
        >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Export as PDF
        </motion.button>
    );
};

export default PDFExportButton;
