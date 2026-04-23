import React from 'react';
import axios from 'axios';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ errorInfo });
        // Fire-and-forget payload to backend
        axios.post('http://127.0.0.1:5000/api/log-error', {
            message: error.message,
            stack: error.stack,
            componentStack: errorInfo?.componentStack
        }).catch(() => { /* silent */ });
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    minHeight: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#0f172a',
                    padding: '2rem'
                }}>
                    <div style={{
                        background: 'rgba(255,255,255,0.05)',
                        backdropFilter: 'blur(20px)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '16px',
                        padding: '3rem',
                        maxWidth: '28rem',
                        textAlign: 'center',
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
                    }}>
                        <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>💥</div>
                        <h2 style={{
                            fontSize: '1.5rem',
                            fontWeight: 'bold',
                            color: '#f87171',
                            marginBottom: '0.75rem'
                        }}>
                            Something Went Wrong
                        </h2>
                        <p style={{
                            color: '#94a3b8',
                            marginBottom: '1.5rem',
                            lineHeight: '1.6',
                            fontSize: '0.875rem'
                        }}>
                            An unexpected error occurred. Our team has been notified. 
                            Please reload the page to continue.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            style={{
                                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                                color: 'white',
                                fontWeight: '600',
                                padding: '0.75rem 2rem',
                                borderRadius: '12px',
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: '1rem',
                                boxShadow: '0 10px 25px -5px rgba(59,130,246,0.3)',
                                transition: 'all 0.3s ease'
                            }}
                            onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
                            onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
                        >
                            Reload Page
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

export default ErrorBoundary;
