import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider } from './context/AuthContext';
import App from './App';
import ErrorBoundary from './ErrorBoundary';
import { initConsoleFilter } from './utils/consoleFilter';
import './index.css';

// Initialize console filtering to suppress external library noise
initConsoleFilter();

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter
            future={{
                v7_startTransition: true,
                v7_relativeSplatPath: true,
            }}
        >
            <ErrorBoundary>
            <AuthProvider>
                <App />
                <ToastContainer
                    position="top-right"
                    autoClose={3000}
                    hideProgressBar={false}
                    newestOnTop
                    closeOnClick
                    pauseOnHover
                    theme="dark"
                />
            </AuthProvider>
            </ErrorBoundary>
            {/* Force HMR Trigger 1 */}
        </BrowserRouter>
    </React.StrictMode>
);
