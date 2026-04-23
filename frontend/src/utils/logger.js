/**
 * Production-Ready Centralized Logging System
 * 
 * Features:
 * - Structured logging with context
 * - Performance monitoring
 * - Error tracking
 * - Log levels (debug, info, warn, error)
 * - Persistent logs in session storage
 * - Export logs for debugging
 */

const LOG_LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3
};

const LOG_CONFIG = {
    // Change to INFO in production to reduce console noise
    minLevel: LOG_LEVELS.DEBUG,
    // Store logs for export/debugging
    persistLogs: true,
    maxStoredLogs: 1000,
    // Group related logs
    useGrouping: true
};

class Logger {
    constructor(context = 'App') {
        this.context = context;
        this.logs = [];
        this.timers = new Map();
        this.loadPersistedLogs();
    }

    loadPersistedLogs() {
        if (!LOG_CONFIG.persistLogs) return;
        
        try {
            const stored = sessionStorage.getItem('app_logs');
            if (stored) {
                this.logs = JSON.parse(stored);
            }
        } catch (e) {
            console.warn('[Logger] Failed to load persisted logs:', e);
        }
    }

    persistLogs() {
        if (!LOG_CONFIG.persistLogs) return;
        
        try {
            // Keep only the most recent logs
            const toStore = this.logs.slice(-LOG_CONFIG.maxStoredLogs);
            sessionStorage.setItem('app_logs', JSON.stringify(toStore));
        } catch (e) {
            console.warn('[Logger] Failed to persist logs:', e);
        }
    }

    createLogEntry(level, message, data = {}) {
        const entry = {
            timestamp: new Date().toISOString(),
            level: Object.keys(LOG_LEVELS)[level],
            context: this.context,
            message,
            data,
            url: window.location.href
        };

        this.logs.push(entry);
        this.persistLogs();

        return entry;
    }

    formatMessage(entry, emoji = '') {
        const time = new Date(entry.timestamp).toLocaleTimeString();
        return `${emoji} [${entry.context}] ${entry.message}`;
    }

    debug(message, data = {}) {
        if (LOG_CONFIG.minLevel > LOG_LEVELS.DEBUG) return;
        
        const entry = this.createLogEntry(LOG_LEVELS.DEBUG, message, data);
        console.log(this.formatMessage(entry, '🔍'), data);
    }

    info(message, data = {}) {
        if (LOG_CONFIG.minLevel > LOG_LEVELS.INFO) return;
        
        const entry = this.createLogEntry(LOG_LEVELS.INFO, message, data);
        console.log(this.formatMessage(entry, '✅'), data);
    }

    warn(message, data = {}) {
        if (LOG_CONFIG.minLevel > LOG_LEVELS.WARN) return;
        
        const entry = this.createLogEntry(LOG_LEVELS.WARN, message, data);
        console.warn(this.formatMessage(entry, '⚠️'), data);
    }

    error(message, error = null, data = {}) {
        const entry = this.createLogEntry(LOG_LEVELS.ERROR, message, {
            ...data,
            error: error ? {
                name: error.name,
                message: error.message,
                stack: error.stack
            } : null
        });
        console.error(this.formatMessage(entry, '❌'), entry.data);
    }

    // Performance monitoring
    startTimer(label) {
        this.timers.set(label, performance.now());
        this.debug(`Timer started: ${label}`);
    }

    endTimer(label) {
        const startTime = this.timers.get(label);
        if (!startTime) {
            this.warn(`Timer "${label}" was never started`);
            return 0;
        }

        const duration = performance.now() - startTime;
        this.timers.delete(label);
        
        this.info(`Timer completed: ${label}`, {
            duration: `${duration.toFixed(2)}ms`
        });

        return duration;
    }

    // Group related logs together
    group(label) {
        if (LOG_CONFIG.useGrouping) {
            console.group(`📁 ${label}`);
        }
    }

    groupEnd() {
        if (LOG_CONFIG.useGrouping) {
            console.groupEnd();
        }
    }

    // Export logs for debugging
    exportLogs() {
        const logData = JSON.stringify(this.logs, null, 2);
        const blob = new Blob([logData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `interview-logs-${Date.now()}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        this.info('Logs exported successfully');
    }

    // Clear all logs
    clearLogs() {
        this.logs = [];
        sessionStorage.removeItem('app_logs');
        this.info('Logs cleared');
    }

    // Get recent logs filtered by level
    getRecentLogs(level = null, count = 50) {
        let filtered = this.logs;
        
        if (level) {
            filtered = filtered.filter(log => log.level === level);
        }
        
        return filtered.slice(-count);
    }

    // Get error summary for debugging
    getErrorSummary() {
        const errors = this.logs.filter(log => log.level === 'ERROR');
        const grouped = {};

        errors.forEach(error => {
            const key = error.message;
            if (!grouped[key]) {
                grouped[key] = {
                    message: error.message,
                    count: 0,
                    firstOccurrence: error.timestamp,
                    lastOccurrence: error.timestamp,
                    contexts: new Set()
                };
            }
            grouped[key].count++;
            grouped[key].lastOccurrence = error.timestamp;
            grouped[key].contexts.add(error.context);
        });

        return Object.values(grouped).map(item => ({
            ...item,
            contexts: Array.from(item.contexts)
        }));
    }
}

// Create logger instances for different parts of the app
export const createLogger = (context) => new Logger(context);

// Global logger for general use
export const logger = new Logger('Global');

// Expose logger globally for debugging in console
if (typeof window !== 'undefined') {
    window.__appLogger = logger;
    window.__exportLogs = () => logger.exportLogs();
    window.__clearLogs = () => logger.clearLogs();
    window.__getErrorSummary = () => {
        const summary = logger.getErrorSummary();
        console.table(summary);
        return summary;
    };
}

export default Logger;
