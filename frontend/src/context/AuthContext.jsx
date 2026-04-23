import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import API from '../api/axios';

const AuthContext = createContext({
    user: null,
    loading: true,
    token: null,
    login: async () => {},
    register: async () => {},
    logout: () => {},
    isAuthenticated: false,
    isAdmin: false,
    isCandidate: false
});

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    // null-safe initial states — keys MUST match axios interceptor ('igToken'/'igUser')
    const [token, setToken] = useState(() => localStorage.getItem('igToken') ?? null);
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem('igUser');
        try {
            return savedUser ? JSON.parse(savedUser) : null;
        } catch (e) {
            return null;
        }
    });
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();

    useEffect(() => {
        checkAuth();

        const handleAuthExpired = () => {
            setToken(null);
            setUser(null);
            delete API.defaults.headers.common['Authorization'];
            toast.error('Session expired. Please log in again.');
            navigate('/login');
        };

        window.addEventListener('auth:expired', handleAuthExpired);

        return () => window.removeEventListener('auth:expired', handleAuthExpired);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const checkAuth = async () => {
        const currentToken = localStorage.getItem('igToken') ?? null;
        const currentUser = localStorage.getItem('igUser') ?? null;

        if (currentToken && currentUser) {
            try {
                API.defaults.headers.common['Authorization'] = `Bearer ${currentToken}`;
                const { data } = await API.get('/auth/me');
                setUser(data);
                localStorage.setItem('igUser', JSON.stringify(data));
                setToken(currentToken);
            } catch (error) {
                console.error("Auth session expired/invalid", error);
                
                // Quiet cleanup without triggering toast or loud redirects on mount
                localStorage.removeItem('igToken');
                localStorage.removeItem('igUser');
                setToken(null);
                setUser(null);
                delete API.defaults.headers.common['Authorization'];
                navigate('/login');
            }
        } else {
            setToken(null);
            setUser(null);
        }
        setLoading(false);
    };

    const login = async (email, password) => {
        const { data } = await API.post('/auth/login', { email, password });
        localStorage.setItem('igToken', data.token);
        localStorage.setItem('igUser', JSON.stringify(data));
        setToken(data.token);
        setUser(data);
        API.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        return data;
    };

    const register = async (name, email, password) => {
        const { data } = await API.post('/auth/register', { name, email, password });
        localStorage.setItem('igToken', data.token);
        localStorage.setItem('igUser', JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
        API.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        return data;
    };

    const logout = () => {
        localStorage.removeItem('igToken');
        localStorage.removeItem('igUser');
        setToken(null);
        setUser(null);
        delete API.defaults.headers.common['Authorization'];
        toast.info('Logged out successfully');
        navigate('/login');
    };

    const value = {
        user,
        loading,
        token,
        login,
        register,
        logout,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'admin',
        isCandidate: user?.role === 'candidate'
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
