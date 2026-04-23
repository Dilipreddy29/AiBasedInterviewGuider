import axios from 'axios';

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
    timeout: 20000, // Reduced from 30s to 20s for faster feedback
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request deduplication cache for GET requests
const requestCache = new Map();
const cacheTimeout = 5000; // 5 second cache for duplicate requests

// Attach JWT token to every request
API.interceptors.request.use((config) => {
    const token = localStorage.getItem('igToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add request timestamp for real-time tracking
    config.metadata = { startTime: Date.now() };
    
    return config;
});

// Retry interceptor: retry up to 2 times on network errors or 5xx with exponential backoff
API.interceptors.response.use(
    (response) => {
        // Log response time for real-time monitoring
        const duration = Date.now() - response.config.metadata.startTime;
        if (duration > 10000) {
            console.warn(`[API] Slow response: ${response.config.url} took ${duration}ms`);
        }
        return response;
    },
    async (error) => {
        const config = error.config;

        // Don't retry if we've already exhausted retries or it's a client error (4xx)
        if (!config || config._retryCount >= 2) {
            return handleAuthError(error);
        }

        const status = error.response?.status;
        const isRetryable = !status || status >= 500; // Network errors (no status) or 5xx

        if (isRetryable) {
            config._retryCount = (config._retryCount || 0) + 1;
            // Faster backoff: 300ms, 600ms (reduced from 500ms, 1000ms)
            const delay = Math.pow(2, config._retryCount) * 150;
            console.warn(`[API] Retrying request (${config._retryCount}/2) after ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            return API(config);
        }

        return handleAuthError(error);
    }
);

// Handle 401 responses globally
function handleAuthError(error) {
    if (error.response?.status === 401) {
        localStorage.removeItem('igToken');
        localStorage.removeItem('igUser');
        
        // Dispatch custom event so AuthContext can handle it without a hard refresh
        window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    return Promise.reject(error);
}

export default API;
