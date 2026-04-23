const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const User = require('../models/User');
const Interview = require('../models/Interview');
const Result = require('../models/Result');
const Score = require('../models/Score');

/**
 * @desc    Get all users (admin)
 * @route   GET /api/admin/users
 * @access  Private (admin)
 */
const getAllUsers = asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 100;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;

    const users = await User.find({}).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit);
    res.json(users);
});

/**
 * @desc    Toggle user active/inactive status
 * @route   PUT /api/admin/users/:id/status
 * @access  Private (admin)
 */
const toggleUserStatus = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error('Valid User ID is required');
    }

    const user = await User.findById(req.params.id);

    if (!user) {
        res.status(404);
        throw new Error('User not found');
    }

    if (user.role === 'admin') {
        res.status(400);
        throw new Error('Cannot deactivate admin users');
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
        message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
        user: { _id: user._id, name: user.name, email: user.email, isActive: user.isActive }
    });
});

/**
 * @desc    Get system reports / stats
 * @route   GET /api/admin/reports
 * @access  Private (admin)
 */
const getSystemReports = asyncHandler(async (req, res) => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
        totalUsers,
        totalInterviews,
        completedInterviews,
        scoreAgg,
        scoreDistribution,
        interviewsPerDay,
        weakAreas,
        recentInterviews
    ] = await Promise.all([
        User.countDocuments({ role: 'candidate' }),
        Interview.countDocuments(),
        Interview.countDocuments({ status: 'completed' }),
        Score.aggregate([
            { $group: { _id: null, avgScore: { $avg: '$overallScore' } } }
        ]),
        Score.aggregate([
            {
                $bucket: {
                    groupBy: '$overallScore',
                    boundaries: [0, 40, 60, 80, 101],
                    default: 'Other',
                    output: { count: { $sum: 1 } }
                }
            }
        ]),
        Interview.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]),
        Score.aggregate([
            {
                $group: {
                    _id: null,
                    avgFacial: { $avg: '$facialScore' },
                    avgPosture: { $avg: '$postureScore' },
                    avgVoice: { $avg: '$voiceScore' },
                    avgAnswer: { $avg: '$answerScore' }
                }
            }
        ]),
        Interview.find({})
            .populate('userId', 'name email')
            .sort({ createdAt: -1 })
            .limit(10)
    ]);

    const avgScore = scoreAgg.length > 0 ? Math.round(scoreAgg[0].avgScore) : 0;

    res.json({
        totalUsers,
        totalInterviews,
        completedInterviews,
        avgScore,
        scoreDistribution,
        interviewsPerDay,
        weakAreas: weakAreas[0] || { avgFacial: 0, avgPosture: 0, avgVoice: 0, avgAnswer: 0 },
        recentInterviews
    });
});

module.exports = { getAllUsers, toggleUserStatus, getSystemReports };
