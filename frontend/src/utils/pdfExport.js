/**
 * PDF Export functionality for interview coaching dashboard
 * Generates branded PDF reports with all feedback and insights
 */

import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * Generate PDF from dashboard content
 * @param {Object} dashboardData - Transformed dashboard data
 * @param {string} filename - Output filename
 * @returns {Promise<void>}
 */
export const exportDashboardPDF = async (dashboardData, filename = 'Interview-Feedback.pdf') => {
    try {
        // Get the dashboard container
        const dashboardElement = document.querySelector('[data-pdf-export]');
        
        if (!dashboardElement) {
            throw new Error('Dashboard element not found for PDF export');
        }

        // Create canvas from HTML
        const canvas = await html2canvas(dashboardElement, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#1a1a2e'
        });

        // Calculate PDF dimensions
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = 210; // A4 width in mm
        const pageHeight = 297; // A4 height in mm
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        // Create PDF
        const pdf = new jsPDF('p', 'mm', 'a4');
        let heightLeft = imgHeight;
        let position = 0;

        // Add content to PDF
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        while (heightLeft > 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }

        // Add metadata
        pdf.setProperties({
            title: `Interview Feedback - ${dashboardData?.metadata?.interviewType || 'Interview'}`,
            subject: 'AI-Generated Interview Coaching Dashboard',
            author: 'Interview Guider',
            creator: 'Interview Guider AI'
        });

        // Save PDF
        pdf.save(filename);
    } catch (error) {
        console.error('Error generating PDF:', error);
        throw new Error(`Failed to generate PDF: ${error.message}`);
    }
};

/**
 * Generate detailed PDF report with structured data
 * Creates a more compact, structured report instead of screenshot
 * @param {Object} dashboardData - Transformed dashboard data
 * @param {Object} result - Full result object from API
 * @param {string} filename - Output filename
 * @returns {Promise<void>}
 */
export const exportDetailedPDF = async (dashboardData, result, filename = 'Interview-Report.pdf') => {
    try {
        if (!dashboardData) {
            throw new Error('Dashboard data is required');
        }

        const pdf = new jsPDF('p', 'mm', 'a4');
        let yPosition = 20;
        const pageHeight = pdf.internal.pageSize.getHeight();
        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 15;
        const contentWidth = pageWidth - 2 * margin;

        // Helper function to add content with automatic page breaks
        const addContent = (content, options = {}) => {
            const {
                fontSize = 12,
                fontColor = [0, 0, 0],
                bold = false,
                underline = false,
                spacing = 5,
                align = 'left'
            } = options;

            // Check if we need a new page
            if (yPosition + fontSize + spacing > pageHeight - 20) {
                pdf.addPage();
                yPosition = 20;
            }

            // Set text properties
            pdf.setFontSize(fontSize);
            pdf.setTextColor(...fontColor);
            if (bold) pdf.setFont(undefined, 'bold');
            if (underline) pdf.setFont(undefined, 'underline');

            // Add text
            const splitText = pdf.splitTextToSize(content, contentWidth);
            pdf.text(splitText, margin, yPosition, { align });

            // Update position
            yPosition += (splitText.length * fontSize) / 2 + spacing;
            pdf.setFont(undefined, 'normal');

            return yPosition;
        };

        // === HEADER ===
        addContent('Interview Coaching Dashboard', {
            fontSize: 20,
            bold: true,
            fontColor: [51, 82, 255],
            spacing: 10,
            align: 'center'
        });

        addContent('AI-Powered Interview Performance Analysis', {
            fontSize: 11,
            fontColor: [100, 100, 100],
            spacing: 15,
            align: 'center'
        });

        // === SCORE SUMMARY ===
        const heroData = dashboardData.heroCard;
        addContent('Performance Overview', {
            fontSize: 14,
            bold: true,
            fontColor: [51, 82, 255],
            spacing: 8
        });

        addContent(`Overall Score: ${heroData.score}/${heroData.maxScore} - ${heroData.performanceLevel}`, {
            fontSize: 12,
            bold: true,
            spacing: 3
        });

        addContent(`Target Score: ${heroData.targetScore} (Potential +${heroData.targetScore - heroData.score} points)`, {
            fontSize: 11,
            spacing: 10
        });

        // === CATEGORY SCORES ===
        addContent('Category Breakdown', {
            fontSize: 12,
            bold: true,
            fontColor: [51, 82, 255],
            spacing: 8
        });

        const categoryNames = {
            answerQuality: 'Answer Quality',
            deliveryConfidence: 'Delivery Confidence',
            communicationClarity: 'Communication Clarity',
            nonVerbalPresence: 'Non-Verbal Presence'
        };

        Object.entries(heroData.categoryScores).forEach(([key, score]) => {
            addContent(`• ${categoryNames[key]}: ${score}/100`, {
                fontSize: 10,
                spacing: 3
            });
        });

        yPosition += 5;

        // === ML SCORES (if available) ===
        const scoreData = dashboardData.scoreBreakdown;
        if (scoreData.mlScores && Object.values(scoreData.mlScores).some(v => v > 0)) {
            addContent('AI Model Analysis', {
                fontSize: 12,
                bold: true,
                fontColor: [51, 82, 255],
                spacing: 8
            });

            const mlNames = {
                facial: 'Facial Expression',
                posture: 'Posture & Alignment',
                voice: 'Voice Analytics'
            };

            Object.entries(scoreData.mlScores).forEach(([key, score]) => {
                if (score > 0) {
                    addContent(`• ${mlNames[key]}: ${score}/100`, {
                        fontSize: 10,
                        spacing: 3
                    });
                }
            });

            yPosition += 5;
        }

        // === COACHING INSIGHT ===
        addContent('Personalized Coaching', {
            fontSize: 12,
            bold: true,
            fontColor: [51, 82, 255],
            spacing: 8
        });

        const coachingData = dashboardData.coachingInsight;
        const weakestScore = Math.min(...Object.values(coachingData.categoryScores));
        addContent(`Focus on improving your weakest area to unlock the most points. Your ${coachingData.performanceLevel} performance shows strong fundamentals.`, {
            fontSize: 10,
            spacing: 10,
            align: 'left'
        });

        // === TOP PRIORITIES ===
        addContent('Top 3 Improvement Priorities', {
            fontSize: 12,
            bold: true,
            fontColor: [51, 82, 255],
            spacing: 8
        });

        const priorities = Object.entries(heroData.categoryScores)
            .sort(([, a], [, b]) => a - b)
            .slice(0, 3);

        priorities.forEach(([key, score], idx) => {
            const targetScore = Math.min(score + 15, 95);
            addContent(`${idx + 1}. ${categoryNames[key]} (${score}→${targetScore}/100)`, {
                fontSize: 11,
                bold: true,
                spacing: 4
            });

            const tip = getTipForCategory(key);
            addContent(`Action: ${tip}`, {
                fontSize: 9,
                fontColor: [100, 100, 100],
                spacing: 6
            });
        });

        // === FOOTER ===
        yPosition = pageHeight - 30;
        addContent('Generated by Interview Guider AI', {
            fontSize: 9,
            fontColor: [150, 150, 150],
            align: 'center'
        });

        addContent(new Date().toLocaleDateString(), {
            fontSize: 8,
            fontColor: [180, 180, 180],
            align: 'center'
        });

        // Save PDF
        pdf.save(filename);
    } catch (error) {
        console.error('Error generating detailed PDF:', error);
        throw new Error(`Failed to generate PDF: ${error.message}`);
    }
};

/**
 * Get category-specific tip for PDF
 * @param {string} category - Category key
 * @returns {string} Action tip
 */
const getTipForCategory = (category) => {
    const tips = {
        answerQuality: 'Use STAR method (Situation, Task, Action, Result) and quantify your achievements',
        deliveryConfidence: 'Eliminate filler words ("um", "uh"), control pace to 120-150 WPM',
        communicationClarity: 'Simplify language, use signposting phrases ("First...", "In summary...")',
        nonVerbalPresence: 'Maintain 70% eye contact, sit forward, smile naturally'
    };

    return tips[category] || 'Practice and refine this skill area';
};

export default {
    exportDashboardPDF,
    exportDetailedPDF
};
