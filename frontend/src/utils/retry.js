/**
 * Production-Ready Retry Logic with Exponential Backoff
 * 
 * Features:
 * - Exponential backoff with jitter
 * - Configurable retry strategies
 * - Circuit breaker pattern
 * - Detailed error tracking
 */

import { createLogger } from './logger';

const logger = createLogger('RetryUtil');

/**
 * Sleep utility for async delays
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Calculate backoff delay with exponential increase and jitter
 */
const calculateBackoff = (attempt, baseDelay = 1000, maxDelay = 30000) => {
    // Exponential: baseDelay * 2^attempt
    const exponentialDelay = baseDelay * Math.pow(2, attempt - 1);
    
    // Add jitter (random 0-25% variance) to prevent thundering herd
    const jitter = exponentialDelay * 0.25 * Math.random();
    
    const delay = Math.min(exponentialDelay + jitter, maxDelay);
    
    return Math.floor(delay);
};

/**
 * Retry a function with exponential backoff
 * 
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Retry configuration
 * @returns {Promise} Result of successful execution
 */
export async function retryWithBackoff(fn, options = {}) {
    const {
        maxAttempts = 3,
        baseDelay = 1000,
        maxDelay = 30000,
        shouldRetry = (error) => true,
        onRetry = (attempt, error, delay) => {},
        label = 'Operation'
    } = options;

    let lastError;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            logger.debug(`${label}: Attempt ${attempt}/${maxAttempts}`);
            
            const result = await fn();
            
            if (attempt > 1) {
                logger.info(`${label}: Succeeded on attempt ${attempt}`);
            }
            
            return result;

        } catch (error) {
            lastError = error;
            
            // Check if we should retry this error
            if (!shouldRetry(error)) {
                logger.error(`${label}: Non-retryable error`, error);
                throw error;
            }

            // If this was the last attempt, throw
            if (attempt === maxAttempts) {
                logger.error(`${label}: All ${maxAttempts} attempts failed`, error);
                throw error;
            }

            // Calculate backoff delay
            const delay = calculateBackoff(attempt, baseDelay, maxDelay);
            
            logger.warn(`${label}: Attempt ${attempt} failed. Retrying in ${delay}ms`, {
                error: error.message,
                attempt,
                delay
            });

            // Call retry callback
            onRetry(attempt, error, delay);

            // Wait before retrying
            await sleep(delay);
        }
    }

    throw lastError;
}

/**
 * Circuit Breaker to prevent cascading failures
 * 
 * States:
 * - CLOSED: Normal operation
 * - OPEN: Failing, reject immediately
 * - HALF_OPEN: Testing if service recovered
 */
class CircuitBreaker {
    constructor(options = {}) {
        this.failureThreshold = options.failureThreshold || 5;
        this.resetTimeout = options.resetTimeout || 60000; // 1 minute
        this.successThreshold = options.successThreshold || 2;
        this.label = options.label || 'CircuitBreaker';
        
        this.state = 'CLOSED';
        this.failureCount = 0;
        this.successCount = 0;
        this.nextAttempt = Date.now();
        
        logger.info(`${this.label} initialized`, {
            failureThreshold: this.failureThreshold,
            resetTimeout: this.resetTimeout
        });
    }

    async execute(fn) {
        // If circuit is OPEN and reset timeout hasn't passed
        if (this.state === 'OPEN') {
            if (Date.now() < this.nextAttempt) {
                const error = new Error('Circuit breaker is OPEN');
                error.circuitBreakerState = this.state;
                logger.warn(`${this.label}: Request rejected (circuit OPEN)`);
                throw error;
            }
            
            // Timeout passed - move to HALF_OPEN for testing
            this.state = 'HALF_OPEN';
            this.successCount = 0;
            logger.info(`${this.label}: Moving to HALF_OPEN state`);
        }

        try {
            const result = await fn();
            this.onSuccess();
            return result;

        } catch (error) {
            this.onFailure();
            throw error;
        }
    }

    onSuccess() {
        this.failureCount = 0;

        if (this.state === 'HALF_OPEN') {
            this.successCount++;
            
            if (this.successCount >= this.successThreshold) {
                this.state = 'CLOSED';
                logger.info(`${this.label}: Circuit CLOSED (service recovered)`);
            }
        }
    }

    onFailure() {
        this.failureCount++;
        this.successCount = 0;

        if (this.failureCount >= this.failureThreshold) {
            this.state = 'OPEN';
            this.nextAttempt = Date.now() + this.resetTimeout;
            
            logger.error(`${this.label}: Circuit OPEN (too many failures)`, {
                failureCount: this.failureCount,
                resetAt: new Date(this.nextAttempt).toISOString()
            });
        }
    }

    reset() {
        this.state = 'CLOSED';
        this.failureCount = 0;
        this.successCount = 0;
        logger.info(`${this.label}: Circuit manually reset`);
    }

    getState() {
        return {
            state: this.state,
            failureCount: this.failureCount,
            successCount: this.successCount,
            nextAttempt: new Date(this.nextAttempt).toISOString()
        };
    }
}

export { CircuitBreaker };

/**
 * Retry helper specifically for API calls
 */
export async function retryApiCall(apiCall, options = {}) {
    return retryWithBackoff(apiCall, {
        maxAttempts: options.maxAttempts || 3,
        baseDelay: options.baseDelay || 1000,
        maxDelay: options.maxDelay || 30000,
        label: options.label || 'API Call',
        
        // Don't retry on client errors (4xx except 429)
        shouldRetry: (error) => {
            const status = error?.response?.status;
            
            // Network errors - always retry
            if (!status) return true;
            
            // Rate limiting (429) - retry with backoff
            if (status === 429) return true;
            
            // Server errors (5xx) - retry
            if (status >= 500) return true;
            
            // Client errors (4xx except 429) - don't retry
            if (status >= 400 && status < 500) {
                logger.warn('Non-retryable client error', { status });
                return false;
            }
            
            return true;
        },
        
        ...options
    });
}

/**
 * Timeout wrapper for promises
 */
export function withTimeout(promise, timeoutMs, label = 'Operation') {
    return Promise.race([
        promise,
        new Promise((_, reject) => {
            setTimeout(() => {
                const error = new Error(`${label} timed out after ${timeoutMs}ms`);
                error.timeout = true;
                reject(error);
            }, timeoutMs);
        })
    ]);
}

export default retryWithBackoff;
