import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const GoalSetting = ({ categoryScores, userId }) => {
    const [goals, setGoals] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        category: 'answerQuality',
        targetScore: 85,
        description: '',
        actionItems: [],
        targetDate: ''
    });
    const [actionInput, setActionInput] = useState('');

    useEffect(() => {
        fetchGoals();
    }, [userId]);

    const fetchGoals = async () => {
        try {
            const response = await fetch('/api/goals');
            const data = await response.json();
            setGoals(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Failed to fetch goals:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateGoal = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch('/api/goals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    actionItems: formData.actionItems.filter(a => a.trim()),
                    targetDate: formData.targetDate || null
                })
            });

            if (response.ok) {
                const newGoal = await response.json();
                setGoals([newGoal, ...goals]);
                setFormData({
                    category: 'answerQuality',
                    targetScore: 85,
                    description: '',
                    actionItems: [],
                    targetDate: ''
                });
                setActionInput('');
                setShowModal(false);
            }
        } catch (error) {
            console.error('Failed to create goal:', error);
        }
    };

    const handleDeleteGoal = async (goalId) => {
        try {
            const response = await fetch(`/api/goals/${goalId}`, { method: 'DELETE' });
            if (response.ok) {
                setGoals(goals.filter(g => g._id !== goalId));
            }
        } catch (error) {
            console.error('Failed to delete goal:', error);
        }
    };

    const handleToggleGoal = async (goalId, completed) => {
        try {
            const response = await fetch(`/api/goals/${goalId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ completed: !completed })
            });

            if (response.ok) {
                const updated = await response.json();
                setGoals(goals.map(g => g._id === goalId ? updated : g));
            }
        } catch (error) {
            console.error('Failed to update goal:', error);
        }
    };

    const getCategoryName = (category) => {
        const names = {
            answerQuality: 'Answer Quality',
            deliveryConfidence: 'Delivery Confidence',
            communicationClarity: 'Communication Clarity',
            nonVerbalPresence: 'Non-Verbal Presence',
            overall: 'Overall Score'
        };
        return names[category] || category;
    };

    const getProgressPercent = (goal) => {
        return Math.min(100, Math.round((goal.currentScore / goal.targetScore) * 100));
    };

    return (
        <div className="mb-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
            >
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Custom Goals</h2>
                        <p className="text-sm text-gray-400">Set targets for each category and track your progress</p>
                    </div>
                    <button
                        onClick={() => setShowModal(true)}
                        className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-semibold hover:from-blue-600 hover:to-cyan-600 transition-all"
                    >
                        + New Goal
                    </button>
                </div>

                {/* Goal Creation Modal */}
                <AnimatePresence>
                    {showModal && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                        >
                            <motion.div
                                initial={{ scale: 0.9 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0.9 }}
                                className="bg-gray-800 rounded-xl p-6 max-w-md w-full border border-white/10"
                            >
                                <h3 className="text-xl font-bold text-white mb-4">Create New Goal</h3>
                                <form onSubmit={handleCreateGoal} className="space-y-4">
                                    {/* Category */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-300 mb-2">Category</label>
                                        <select
                                            value={formData.category}
                                            onChange={(e) => setFormData({...formData, category: e.target.value})}
                                            className="w-full px-3 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white text-sm"
                                        >
                                            <option value="answerQuality">Answer Quality</option>
                                            <option value="deliveryConfidence">Delivery Confidence</option>
                                            <option value="communicationClarity">Communication Clarity</option>
                                            <option value="nonVerbalPresence">Non-Verbal Presence</option>
                                            <option value="overall">Overall Score</option>
                                        </select>
                                    </div>

                                    {/* Target Score */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-300 mb-2">
                                            Target Score: <span className="text-blue-400">{formData.targetScore}</span>
                                        </label>
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={formData.targetScore}
                                            onChange={(e) => setFormData({...formData, targetScore: parseInt(e.target.value)})}
                                            className="w-full"
                                        />
                                    </div>

                                    {/* Target Date */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-300 mb-2">Target Date (Optional)</label>
                                        <input
                                            type="date"
                                            value={formData.targetDate}
                                            onChange={(e) => setFormData({...formData, targetDate: e.target.value})}
                                            className="w-full px-3 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white text-sm"
                                        />
                                    </div>

                                    {/* Description */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-300 mb-2">Description</label>
                                        <textarea
                                            value={formData.description}
                                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                                            placeholder="Why is this goal important?"
                                            className="w-full px-3 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white text-sm resize-none"
                                            rows="2"
                                        />
                                    </div>

                                    {/* Action Items */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-300 mb-2">Action Items</label>
                                        <div className="space-y-2">
                                            {formData.actionItems.map((item, i) => (
                                                <div key={i} className="flex gap-2">
                                                    <input
                                                        type="text"
                                                        value={item}
                                                        onChange={(e) => {
                                                            const newItems = [...formData.actionItems];
                                                            newItems[i] = e.target.value;
                                                            setFormData({...formData, actionItems: newItems});
                                                        }}
                                                        className="flex-1 px-3 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white text-sm"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setFormData({...formData, actionItems: formData.actionItems.filter((_, idx) => idx !== i)})}
                                                        className="px-2 py-2 text-red-400 hover:text-red-300"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            ))}
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={actionInput}
                                                    onChange={(e) => setActionInput(e.target.value)}
                                                    placeholder="Add action item..."
                                                    className="flex-1 px-3 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white text-sm"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (actionInput.trim()) {
                                                            setFormData({...formData, actionItems: [...formData.actionItems, actionInput]});
                                                            setActionInput('');
                                                        }
                                                    }}
                                                    className="px-3 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Buttons */}
                                    <div className="flex gap-3 pt-4">
                                        <button
                                            type="button"
                                            onClick={() => setShowModal(false)}
                                            className="flex-1 px-3 py-2 rounded-lg border border-gray-600 text-white hover:bg-gray-700"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="flex-1 px-3 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600"
                                        >
                                            Create Goal
                                        </button>
                                    </div>
                                </form>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Goals List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {goals.map((goal, i) => {
                        const progress = getProgressPercent(goal);
                        const daysLeft = goal.targetDate ? Math.ceil((new Date(goal.targetDate) - new Date()) / (1000 * 60 * 60 * 24)) : null;

                        return (
                            <motion.div
                                key={goal._id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.05 }}
                                className={`glass-card p-5 border rounded-lg cursor-pointer transition-all ${
                                    goal.completed
                                        ? 'border-green-500/30 opacity-75'
                                        : 'border-white/10 hover:border-white/20'
                                }`}
                                onClick={() => handleToggleGoal(goal._id, goal.completed)}
                            >
                                {/* Header */}
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex-1">
                                        <h3 className="text-sm font-semibold text-white">{getCategoryName(goal.category)}</h3>
                                        {goal.description && (
                                            <p className="text-xs text-gray-400 mt-1">{goal.description}</p>
                                        )}
                                    </div>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteGoal(goal._id);
                                        }}
                                        className="text-gray-400 hover:text-red-400 text-lg"
                                    >
                                        ✕
                                    </button>
                                </div>

                                {/* Target */}
                                <div className="mb-3">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-xs text-gray-400">Progress</span>
                                        <span className={`text-sm font-bold ${goal.completed ? 'text-green-400' : 'text-blue-400'}`}>
                                            {goal.currentScore} / {goal.targetScore}
                                        </span>
                                    </div>
                                    <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${progress}%` }}
                                            className={`h-full ${goal.completed ? 'bg-green-500' : 'bg-blue-500'}`}
                                        />
                                    </div>
                                    <p className="text-xs text-gray-400 mt-1">{progress}% complete</p>
                                </div>

                                {/* Timeline */}
                                {goal.targetDate && (
                                    <div className="text-xs text-gray-400 mb-2">
                                        {daysLeft > 0 ? `${daysLeft} days left` : daysLeft === 0 ? 'Due today!' : 'Overdue'}
                                    </div>
                                )}

                                {/* Status Badge */}
                                <div className="flex gap-2">
                                    {goal.completed && (
                                        <span className="inline-block px-2 py-1 text-xs bg-green-500/20 text-green-400 rounded">
                                            ✓ Completed
                                        </span>
                                    )}
                                    {goal.milestones.length > 0 && (
                                        <span className="inline-block px-2 py-1 text-xs bg-blue-500/20 text-blue-400 rounded">
                                            {goal.milestones.length} milestone{goal.milestones.length !== 1 ? 's' : ''}
                                        </span>
                                    )}
                                </div>
                            </motion.div>
                        );
                    })}
                </div>

                {goals.length === 0 && !loading && (
                    <div className="text-center py-12">
                        <p className="text-gray-400 mb-4">No goals yet. Create one to get started!</p>
                        <button
                            onClick={() => setShowModal(true)}
                            className="px-6 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 font-semibold"
                        >
                            Create Your First Goal
                        </button>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export default GoalSetting;
