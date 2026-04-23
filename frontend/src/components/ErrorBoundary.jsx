/**
 * Production Error Boundary Component
 * 
 * Catches React errors and provides graceful fallback UI
 */

import React from 'react';
import { createLogger } from '../utils/logger';

const logger = createLogger('ErrorBoundary');

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
            errorCount: 0
        };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        const errorCount = this.state.errorCount + 1;

        logger.error('React Error Boundary caught error', error, {
            componentStack: errorInfo.componentStack,
            errorCount
        });

        this.setState({
            error,
            errorInfo,
            errorCount
        });

        // Send to error reporting service if available
        if (typeof window !== 'undefined' && window.reportError) {
            window.reportError(error, errorInfo);
        }
    }

    handleReset = () => {
        logger.info('Resetting error boundary');
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null
        });
        
        // Call custom reset handler if provided
        if (this.props.onReset) {
            this.props.onReset();
        }
    };

    handleReload = () => {
        logger.info('Reloading page');
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            // Use custom fallback if provided
            if (this.props.fallback) {
                return this.props.fallback({
                    error: this.state.error,
                    errorInfo: this.state.errorInfo,
                    reset: this.handleReset
                });
            }

            // Default fallback UI
            return (
                <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
                    <div className="max-w-lg w-full bg-gray-800 rounded-lg shadow-xl p-8">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="text-4xl">⚠️</div>
                            <h1 className="text-2xl font-bold text-white">
                                Something went wrong
                            </h1>
                        </div>

                        <p className="text-gray-300 mb-4">
                            We encountered an unexpected error. This has been logged and we'll look into it.
                        </p>

                        {this.state.error && (
                            <details className="mb-4 bg-gray-900 rounded p-4">
                                <summary className="text-sm text-gray-400 cursor-pointer hover:text-gray-300">
                                    Error Details
                                </summary>
                                <div className="mt-2 text-xs font-mono text-red-400 overflow-auto max-h-40">
                                    <div className="mb-2">
                                        <strong>Error:</strong> {this.state.error.toString()}
                                    </div>
                                    {this.state.errorInfo && (
                                        <div>
                                            <strong>Component Stack:</strong>
                                            <pre className="text-[10px] mt-1 overflow-auto">
                                                {this.state.errorInfo.componentStack}
                                            </pre>
                                        </div>
                                    )}
                                </div>
                            </details>
                        )}

                        <div className="flex gap-3">
                            <button
                                onClick={this.handleReset}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition"
                            >
                                Try Again
                            </button>
                            <button
                                onClick={this.handleReload}
                                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded transition"
                            >
                                Reload Page
                            </button>
                        </div>

                        {this.state.errorCount > 2 && (
                            <div className="mt-4 p-3 bg-yellow-900/30 border border-yellow-600 rounded text-yellow-300 text-sm">
                                This error has occurred {this.state.errorCount} times. 
                                You may want to reload the page or contact support.
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
