const express = require('express');
const {
    createGoal,
    getUserGoals,
    getGoal,
    updateGoal,
    deleteGoal,
    recordMilestone,
    getGoalStats
} = require('../controllers/goalController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require authentication
router.use(protect);

// CRUD operations
router.post('/', createGoal);
router.get('/', getUserGoals);
router.get('/stats', getGoalStats);
router.get('/:id', getGoal);
router.put('/:id', updateGoal);
router.delete('/:id', deleteGoal);

// Milestone tracking
router.post('/:id/milestone', recordMilestone);

module.exports = router;
