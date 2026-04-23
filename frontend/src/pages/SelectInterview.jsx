import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import {
    AcademicCapIcon,
    BriefcaseIcon,
    ChatBubbleLeftRightIcon,
    SignalIcon,
    ArrowRightIcon
} from '@heroicons/react/24/outline';

const categories = [
    { value: 'Technical', icon: AcademicCapIcon, desc: 'Data structures, algorithms, system design, coding' },
    { value: 'HR', icon: BriefcaseIcon, desc: 'Behavioral, situational, cultural fit questions' },
    { value: 'Communication', icon: ChatBubbleLeftRightIcon, desc: 'Presentation, clarity, persuasion skills' }
];

const difficulties = [
    { value: 'Easy', color: 'from-green-500/20 to-emerald-500/20', border: 'border-green-500/30', text: 'text-green-400' },
    { value: 'Medium', color: 'from-yellow-500/20 to-amber-500/20', border: 'border-yellow-500/30', text: 'text-yellow-400' },
    { value: 'Hard', color: 'from-red-500/20 to-rose-500/20', border: 'border-red-500/30', text: 'text-red-400' }
];

const SelectInterview = () => {
     const navigate = useNavigate();
     const [selected, setSelected] = useState({ type: '', difficulty: '', role: '', questionCount: 3 });
     const [customQuestionInput, setCustomQuestionInput] = useState('');
     const [customQuestions, setCustomQuestions] = useState([]);

    const handleAddCustomQuestion = () => {
        if (!customQuestionInput.trim()) return;
        setCustomQuestions([...customQuestions, customQuestionInput.trim()]);
        setCustomQuestionInput('');
        toast.success("Custom question added!");
    };
    
    const removeCustomQuestion = (idx) => {
        setCustomQuestions(customQuestions.filter((_, i) => i !== idx));
    };

    const handleStart = () => {
        if (!selected.type || !selected.difficulty) {
            return toast.error('Please select interview type and difficulty');
        }
        navigate('/instructions', { 
            state: { 
                ...selected, 
                role: selected.role || 'General',
                customQuestions 
            } 
        });
    };

    return (
        <div className="page-container">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl mx-auto"
            >
                <div className="text-center mb-10">
                    <h1 className="text-3xl font-bold text-white mb-2">Configure Your Interview</h1>
                    <p className="text-gray-400">Select the type, difficulty, and target role for your practice session.</p>
                </div>

                {/* Category Selection */}
                <div className="mb-8">
                    <h2 className="text-lg font-semibold text-white mb-4">Interview Type</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {categories.map(({ value, icon: Icon, desc }) => (
                            <button
                                key={value}
                                onClick={() => setSelected({ ...selected, type: value })}
                                className={`glass-card p-5 text-left transition-all duration-300 hover:scale-[1.02] ${selected.type === value
                                        ? 'ring-2 ring-gold-accent bg-gold-accent/10'
                                        : 'hover:bg-white/[0.07]'
                                    }`}
                            >
                                <Icon className={`w-8 h-8 mb-3 ${selected.type === value ? 'text-gold-accent' : 'text-gray-400'}`} />
                                <h3 className="text-white font-semibold mb-1">{value}</h3>
                                <p className="text-gray-500 text-xs">{desc}</p>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Difficulty Selection */}
                <div className="mb-8">
                    <h2 className="text-lg font-semibold text-white mb-4">Difficulty Level</h2>
                    <div className="grid grid-cols-3 gap-4">
                        {difficulties.map(({ value, color, border, text }) => (
                            <button
                                key={value}
                                onClick={() => setSelected({ ...selected, difficulty: value })}
                                className={`glass-card p-4 text-center transition-all duration-300 hover:scale-[1.02] bg-gradient-to-br ${color} border ${border} ${selected.difficulty === value ? 'ring-2 ring-gold-accent' : ''
                                    }`}
                            >
                                <SignalIcon className={`w-6 h-6 mx-auto mb-2 ${text}`} />
                                <span className={`font-semibold ${text}`}>{value}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Role Input */}
                <div className="mb-10">
                    <h2 className="text-lg font-semibold text-white mb-4">Target Role (Optional)</h2>
                    <input
                        type="text"
                        maxLength={50}
                        value={selected.role}
                        onChange={(e) => setSelected({ ...selected, role: e.target.value })}
                        className="input-field"
                        placeholder="e.g., SDE, Product Manager, Data Analyst"
                    />
                </div>

                {/* Custom Questions Feature */}
                <div className="mb-10">
                    <h2 className="text-lg font-semibold text-white mb-4">Add Custom Questions (Optional)</h2>
                    <div className="flex gap-2">
                        <textarea
                            value={customQuestionInput}
                            onChange={(e) => setCustomQuestionInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleAddCustomQuestion();
                                }
                            }}
                            className="input-field flex-1 resize-none"
                            placeholder="Type a specific question you want to be asked..."
                            rows="2"
                        />
                        <button 
                            onClick={handleAddCustomQuestion}
                            className="gold-btn py-2 px-6 rounded-lg flex items-center shrink-0"
                        >
                            Add
                        </button>
                    </div>
                    {customQuestions.length > 0 && (
                        <div className="mt-4 space-y-2 max-h-48 overflow-y-auto custom-scrollbar p-2 bg-black/20 rounded-xl">
                            {customQuestions.map((q, i) => (
                                <div key={i} className="flex justify-between items-start gap-4 p-3 glass-card bg-white/5 group">
                                    <p className="text-sm text-gray-300 leading-relaxed break-words flex-1">
                                        <span className="font-bold text-gold-accent mr-2">Q{i+1}.</span> 
                                        {q}
                                    </p>
                                    <button 
                                        onClick={() => removeCustomQuestion(i)}
                                        className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                                        title="Remove question"
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Question Count Selection */}
                <div className="mb-10">
                    <h2 className="text-lg font-semibold text-white mb-4">Number of Questions (1-3)</h2>
                    <input
                        type="number"
                        min="1"
                        max="3"
                        value={selected.questionCount}
                        onChange={(e) => {
                            let val = parseInt(e.target.value);
                            if (!isNaN(val)) {
                                setSelected({ ...selected, questionCount: Math.min(3, Math.max(1, val)) });
                            } else if (e.target.value === '') {
                                setSelected({ ...selected, questionCount: '' });
                            }
                        }}
                        onBlur={() => {
                            if (!selected.questionCount || selected.questionCount < 1) {
                                setSelected({ ...selected, questionCount: 1 });
                            }
                        }}
                        className="input-field"
                        placeholder="Enter a number from 1 to 3"
                    />
                    <p className="text-gray-400 text-xs mt-2">💡 Tip: Start with 3 questions to quickly see your interview score. You can do longer interviews later.</p>
                </div>

                {/* Start Button */}
                <button
                    onClick={handleStart}
                    disabled={!selected.type || !selected.difficulty}
                    className="w-full gold-btn flex items-center justify-center gap-2 text-lg py-4"
                >
                    Continue to Instructions
                    <ArrowRightIcon className="w-5 h-5" />
                </button>
            </motion.div>
        </div>
    );
};

export default SelectInterview;
