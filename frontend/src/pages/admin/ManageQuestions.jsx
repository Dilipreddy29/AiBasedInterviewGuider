import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import API from '../../api/axios';
import { PlusIcon, PencilIcon, TrashIcon, XMarkIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const ManageQuestions = () => {
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [filterDifficulty, setFilterDifficulty] = useState('');
    const [form, setForm] = useState({ text: '', category: 'HR', difficulty: 'Easy', role: 'General' });

    useEffect(() => { fetchQuestions(); }, []);

    const fetchQuestions = async () => {
        try {
            const { data } = await API.get('/questions/all');
            setQuestions(data);
        } catch (error) {
            toast.error('Failed to fetch questions');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editing) {
                await API.put(`/questions/${editing._id}`, form);
                toast.success('Question updated');
            } else {
                await API.post('/questions', form);
                toast.success('Question added');
            }
            resetForm();
            fetchQuestions();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Operation failed');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this question?')) return;
        try {
            await API.delete(`/questions/${id}`);
            toast.success('Question deleted');
            fetchQuestions();
        } catch (error) {
            toast.error('Delete failed');
        }
    };

    const handleEdit = (question) => {
        setEditing(question);
        setForm({ text: question.text, category: question.category, difficulty: question.difficulty, role: question.role || 'General' });
        setShowModal(true);
    };

    const resetForm = () => {
        setForm({ text: '', category: 'HR', difficulty: 'Easy', role: 'General' });
        setEditing(null);
        setShowModal(false);
    };

    const filtered = questions.filter(q => {
        const matchSearch = q.text.toLowerCase().includes(search.toLowerCase());
        const matchCategory = !filterCategory || q.category === filterCategory;
        const matchDifficulty = !filterDifficulty || q.difficulty === filterDifficulty;
        return matchSearch && matchCategory && matchDifficulty;
    });

    if (loading) {
        return <div className="page-container"><div className="skeleton h-96 rounded-2xl" /></div>;
    }

    return (
        <div className="page-container">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                    <h1 className="text-3xl font-bold text-white">Manage Questions</h1>
                    <button onClick={() => { resetForm(); setShowModal(true); }} className="gradient-btn flex items-center gap-2 mt-4 sm:mt-0">
                        <PlusIcon className="w-5 h-5" /> Add Question
                    </button>
                </div>

                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                    <div className="relative flex-1">
                        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                        <input
                            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                            className="input-field pl-10" placeholder="Search questions..."
                        />
                    </div>
                    <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="input-field w-auto">
                        <option value="">All Categories</option>
                        <option value="HR">HR</option>
                        <option value="Technical">Technical</option>
                        <option value="Communication">Communication</option>
                    </select>
                    <select value={filterDifficulty} onChange={(e) => setFilterDifficulty(e.target.value)} className="input-field w-auto">
                        <option value="">All Difficulties</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                    </select>
                </div>

                {/* Questions Table */}
                <div className="glass-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-white/10">
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Question</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Category</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Difficulty</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Role</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((q) => (
                                    <tr key={q._id} className="border-b border-white/5 hover:bg-white/[0.03]">
                                        <td className="px-5 py-4 text-sm text-gray-300 max-w-md truncate">{q.text}</td>
                                        <td className="px-5 py-4"><span className="badge badge-blue">{q.category}</span></td>
                                        <td className="px-5 py-4">
                                            <span className={`badge ${q.difficulty === 'Easy' ? 'badge-green' : q.difficulty === 'Medium' ? 'badge-yellow' : 'badge-red'}`}>
                                                {q.difficulty}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-sm text-gray-400">{q.role || 'General'}</td>
                                        <td className="px-5 py-4">
                                            <div className="flex gap-2">
                                                <button onClick={() => handleEdit(q)} className="p-1.5 rounded-lg hover:bg-blue-500/10 text-blue-400">
                                                    <PencilIcon className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => handleDelete(q._id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-400">
                                                    <TrashIcon className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {filtered.length === 0 && (
                        <div className="p-8 text-center text-gray-500">No questions found</div>
                    )}
                </div>

                {/* Modal */}
                {showModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="glass-card p-6 w-full max-w-lg"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-white">{editing ? 'Edit Question' : 'Add Question'}</h2>
                                <button onClick={resetForm} className="p-1 hover:bg-white/10 rounded-lg"><XMarkIcon className="w-5 h-5 text-gray-400" /></button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm text-gray-300 mb-1">Question Text</label>
                                    <textarea
                                        value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })}
                                        className="input-field h-24 resize-none" required minLength={10}
                                        placeholder="Enter the interview question..."
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm text-gray-300 mb-1">Category</label>
                                        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                                            <option value="HR">HR</option>
                                            <option value="Technical">Technical</option>
                                            <option value="Communication">Communication</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-300 mb-1">Difficulty</label>
                                        <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="input-field">
                                            <option value="Easy">Easy</option>
                                            <option value="Medium">Medium</option>
                                            <option value="Hard">Hard</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-300 mb-1">Role (Optional)</label>
                                    <input
                                        type="text" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
                                        className="input-field" placeholder="e.g. SDE, PM, General"
                                    />
                                </div>
                                <div className="flex gap-3 pt-2">
                                    <button type="button" onClick={resetForm} className="flex-1 py-3 rounded-xl border border-white/20 text-gray-300 hover:bg-white/5 transition-all">
                                        Cancel
                                    </button>
                                    <button type="submit" className="flex-1 gradient-btn">
                                        {editing ? 'Update' : 'Add'} Question
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export default ManageQuestions;
