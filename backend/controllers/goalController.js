const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Goal = require('../models/Goal');
const User = require('../models/User');

/**
 * @desc    Create a new goal for a user
 * @route   POST /api/goals
 * @access  Private
 */
const createGoal = asyncHandler(async (req, res) => {
    const { category, targetScore, description, actionItems, targetDate } = req.body;

    if (!category || targetScore === undefined) {
        res.status(400);
        throw new Error('Category and target score are required');
    }

    const goal = await Goal.create({
        userId: req.user.userId,
        category,
        targetScore,
        description: description || '',
        actionItems: actionItems || [],
        targetDate: targetDate ? new Date(targetDate) : null
    });

    res.status(201).json(goal);
});

/**
 * @desc    Get all goals for the current user
 * @route   GET /api/goals
 * @access  Private
 */
const getUserGoals = asyncHandler(async (req, res) => {
    const goals = await Goal.find({ userId: req.user.userId })
        .sort({ createdAt: -1 });

    res.status(200).json(goals);
});

/**
 * @desc    Get a specific goal
 * @route   GET /api/goals/:id
 * @access  Private
 */
const getGoal = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error('Invalid goal ID');
    }

    const goal = await Goal.findById(req.params.id);

    if (!goal) {
        res.status(404);
        throw new Error('Goal not found');
    }

    // Verify ownership
    if (goal.userId.toString() !== req.user.userId.toString()) {
        res.status(403);
        throw new Error('Not authorized to view this goal');
    }

    res.status(200).json(goal);
});

/**
 * @desc    Update a goal
 * @route   PUT /api/goals/:id
 * @access  Private
 */
const updateGoal = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error('Invalid goal ID');
    }

    const goal = await Goal.findById(req.params.id);

    if (!goal) {
        res.status(404);
        throw new Error('Goal not found');
    }

    // Verify ownership
    if (goal.userId.toString() !== req.user.userId.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this goal');
    }

    // Update fields
    const allowedFields = ['targetScore', 'description', 'actionItems', 'targetDate', 'completed'];
    Object.keys(req.body).forEach(key => {
        if (allowedFields.includes(key)) {
            if (key === 'completed' && req.body[key] && !goal.completed) {
                goal.completedAt = new Date();
            }
            goal[key] = req.body[key];
        }
    });

    await goal.save();
    res.status(200).json(goal);
});

/**
 * @desc    Delete a goal
 * @route   DELETE /api/goals/:id
 * @access  Private
 */
const deleteGoal = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error('Invalid goal ID');
    }

    const goal = await Goal.findById(req.params.id);

    if (!goal) {
        res.status(404);
        throw new Error('Goal not found');
    }

    // Verify ownership
    if (goal.userId.toString() !== req.user.userId.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this goal');
    }

    await Goal.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Goal deleted successfully' });
});

/**
 * @desc    Record a milestone (interview score achievement)
 * @route   POST /api/goals/:id/milestone
 * @access  Private
 */
const recordMilestone = asyncHandler(async (req, res) => {
    const { score, interviewId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error('Invalid goal ID');
    }

    if (score === undefined) {
        res.status(400);
        throw new Error('Score is required');
    }

    const goal = await Goal.findById(req.params.id);

    if (!goal) {
        res.status(404);
        throw new Error('Goal not found');
    }

    // Verify ownership
    if (goal.userId.toString() !== req.user.userId.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this goal');
    }

    // Add milestone
    goal.milestones.push({
        score,
        achievedAt: new Date(),
        interviewId: interviewId || null
    });

    // Update current score
    goal.currentScore = Math.max(goal.currentScore, score);

    // Check if goal is achieved
    if (goal.currentScore >= goal.targetScore && !goal.completed) {
        goal.completed = true;
        goal.completedAt = new Date();
    }

    await goal.save();
    res.status(200).json(goal);
});

/**
 * @desc    Get goal progress statistics
 * @route   GET /api/goals/stats
 * @access  Private
 */
const getGoalStats = asyncHandler(async (req, res) => {
    const goals = await Goal.find({ userId: req.user.userId });

    const stats = {
        total: goals.length,
        completed: goals.filter(g => g.completed).length,
        inProgress: goals.filter(g => !g.completed).length,
        byCategory: {}
    };

    // Group by category
    goals.forEach(goal => {
        if (!stats.byCategory[goal.category]) {
            stats.byCategory[goal.category] = {
                total: 0,
                completed: 0,
                avgTarget: 0,
                avgCurrent: 0
            };
        }
        stats.byCategory[goal.category].total++;
        if (goal.completed) stats.byCategory[goal.category].completed++;
        stats.byCategory[goal.category].avgTarget += goal.targetScore;
        stats.byCategory[goal.category].avgCurrent += goal.currentScore;
    });

    // Average calculations
    Object.keys(stats.byCategory).forEach(cat => {
        const data = stats.byCategory[cat];
        data.avgTarget = Math.round(data.avgTarget / data.total);
        data.avgCurrent = Math.round(data.avgCurrent / data.total);
    });

    res.status(200).json(stats);
});

module.exports = {
    createGoal,
    getUserGoals,
    getGoal,
    updateGoal,
    deleteGoal,
    recordMilestone,
    getGoalStats
};
