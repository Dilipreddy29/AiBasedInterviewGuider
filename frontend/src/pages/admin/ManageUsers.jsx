import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import API from '../../api/axios';

const ManageUsers = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchUsers(); }, []);

    const fetchUsers = async () => {
        try {
            const { data } = await API.get('/admin/users');
            setUsers(data);
        } catch (error) {
            toast.error('Failed to fetch users');
        } finally {
            setLoading(false);
        }
    };

    const toggleStatus = async (userId) => {
        try {
            const { data } = await API.put(`/admin/users/${userId}/status`);
            toast.success(data.message);
            fetchUsers();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Status update failed');
        }
    };

    if (loading) {
        return <div className="page-container"><div className="skeleton h-96 rounded-2xl" /></div>;
    }

    return (
        <div className="page-container">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <h1 className="text-3xl font-bold text-white mb-8">Manage Users</h1>

                <div className="glass-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-white/10">
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Name</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Email</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Role</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Status</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Joined</th>
                                    <th className="px-5 py-3 text-left text-xs text-gray-400 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((user) => (
                                    <tr key={user._id} className="border-b border-white/5 hover:bg-white/[0.03]">
                                        <td className="px-5 py-4 text-sm text-white font-medium">{user.name}</td>
                                        <td className="px-5 py-4 text-sm text-gray-400">{user.email}</td>
                                        <td className="px-5 py-4">
                                            <span className={`badge ${user.role === 'admin' ? 'badge-red' : 'badge-blue'}`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className={`badge ${user.isActive ? 'badge-green' : 'badge-red'}`}>
                                                {user.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-sm text-gray-500">
                                            {new Date(user.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-5 py-4">
                                            {user.role !== 'admin' && (
                                                <button
                                                    onClick={() => toggleStatus(user._id)}
                                                    className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${user.isActive
                                                            ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                                                            : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
                                                        }`}
                                                >
                                                    {user.isActive ? 'Deactivate' : 'Activate'}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default ManageUsers;
