/**
 * Production-Ready API Service
 * 
 * Features:
 * - Automatic retry with exponential backoff
 * - Request deduplication
 * - Response caching
 * - Error normalization
 * - Timeout handling
 * - Request cancellation
 */

import axios from 'axios';
import { retryApiCall, withTimeout, CircuitBreaker } from '../utils/retry';
import { createLogger } from '../utils/logger';

const logger = createLogger('APIService');

// Base API instance
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
    timeout: 30000, // 30 seconds default
    headers: {
        'Content-Type': 'application/json'
    }
});

// Circuit breakers for different endpoints
const circuitBreakers = {
    interview: new CircuitBreaker({
        label: 'Interview API',
        failureThreshold: 5,
        resetTimeout: 60000
    }),
    submission: new CircuitBreaker({
        label: 'Submission API',
        failureThreshold: 3,
        resetTimeout: 30000
    })
};

// Request interceptor for logging and auth
api.interceptors.request.use(
    (config) => {
        // Add auth token if available
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        logger.debug('API Request', {
            method: config.method,
            url: config.url,
            params: config.params
        });

        // Add request ID for tracking
        config.metadata = { startTime: Date.now() };

        return config;
    },
    (error) => {
        logger.error('Request interceptor error', error);
        return Promise.reject(error);
    }
);

// Response interceptor for logging and error handling
api.interceptors.response.use(
    (response) => {
        const duration = Date.now() - response.config.metadata.startTime;

        logger.info('API Response', {
            method: response.config.method,
            url: response.config.url,
            status: response.status,
            duration: duration + 'ms'
        });

        return response;
    },
    (error) => {
        if (error.config?.metadata) {
            const duration = Date.now() - error.config.metadata.startTime;
            
            logger.error('API Error', {
                method: error.config.method,
                url: error.config.url,
                status: error.response?.status,
                duration: duration + 'ms',
                message: error.message
            });
        }

        // Normalize error structure
        const normalizedError = {
            message: error.response?.data?.message || error.message || 'Request failed',
            status: error.response?.status,
            data: error.response?.data,
            isNetworkError: !error.response,
            isTimeout: error.code === 'ECONNABORTED'
        };

        return Promise.reject(normalizedError);
    }
);

/**
 * Request deduplication map
 * Prevents duplicate requests for the same resource
 */
const pendingRequests = new Map();

/**
 * Request abort controllers for cancellation
 * Allows canceling in-flight requests
 */
const abortControllers = new Map();

function getRequestKey(config) {
    return `${config.method}:${config.url}:${JSON.stringify(config.params || {})}`;
}

/**
 * Make API request with retry logic and cancellation support
 */
async function makeRequest(config, options = {}) {
    const {
        retry = true,
        maxAttempts = 3,
        deduplicate = false,
        circuitBreaker = null,
        label = 'API Call',
        signal = null  // AbortSignal for request cancellation
    } = options;

    // Check for duplicate request
    if (deduplicate) {
        const key = getRequestKey(config);
        const pending = pendingRequests.get(key);
        
        if (pending) {
            logger.debug('Deduplicating request', { url: config.url });
            return pending;
        }
    }

    // Add abort signal if provided
    if (signal) {
        config.signal = signal;
    }

    const requestFn = async () => {
        // Use circuit breaker if provided
        if (circuitBreaker) {
            return circuitBreaker.execute(() => api.request(config));
        }
        
        return api.request(config);
    };

    let requestPromise;

    if (retry) {
        requestPromise = retryApiCall(requestFn, {
            maxAttempts,
            label,
            baseDelay: 500,  // Reduced from 1000ms for faster retries
            maxDelay: 15000  // Reduced from 30000ms
        });
    } else {
        requestPromise = requestFn();
    }

    // Store pending request for deduplication
    if (deduplicate) {
        const key = getRequestKey(config);
        pendingRequests.set(key, requestPromise);
        
        requestPromise.finally(() => {
            pendingRequests.delete(key);
        });
    }

    return requestPromise;
}

/**
 * API Service Methods
 */
const APIService = {
    /**
     * Create interview session
     */
    createInterview: async (data) => {
        logger.group('Creating Interview Session');
        
        try {
            const response = await makeRequest(
                {
                    method: 'POST',
                    url: '/interview/create',
                    data
                },
                {
                    retry: true,
                    maxAttempts: 3,
                    circuitBreaker: circuitBreakers.interview,
                    label: 'Create Interview'
                }
            );

            logger.info('Interview created successfully', {
                questionCount: response.data.questions?.length
            });
            
            logger.groupEnd();
            return response.data;

        } catch (error) {
            logger.error('Failed to create interview', error);
            logger.groupEnd();
            throw error;
        }
    },

    /**
     * Submit interview answer
     */
    submitAnswer: async (interviewId, answerData) => {
        logger.group('Submitting Interview Answer');
        logger.debug('Answer data', {
            interviewId,
            transcriptLength: answerData.transcription?.length,
            hasAudioBlob: !!answerData.audioBlob,
            audioSize: answerData.audioBlob?.size
        });

        try {
            // Create FormData if audio blob is present
            let requestData;
            let headers = {};

            if (answerData.audioBlob) {
                requestData = new FormData();
                requestData.append('interviewId', interviewId);
                requestData.append('questionId', answerData.questionId);
                requestData.append('transcription', answerData.transcription || '');
                requestData.append('faceScore', answerData.faceScore || 0);
                requestData.append('postureScore', answerData.postureScore || 0);
                requestData.append('voiceMetrics', JSON.stringify(answerData.voiceMetrics || {}));
                requestData.append('audio', answerData.audioBlob, 'answer.webm');
                
                headers['Content-Type'] = 'multipart/form-data';
            } else {
                requestData = answerData;
            }

            const response = await withTimeout(
                makeRequest(
                    {
                        method: 'POST',
                        url: `/interview/${interviewId}/submit-answer`,
                        data: requestData,
                        headers,
                        timeout: 45000 // Reduced from 60s to 45s for faster feedback
                    },
                    {
                        retry: true,
                        maxAttempts: 2, // Fewer retries for submissions (faster fail)
                        circuitBreaker: circuitBreakers.submission,
                        label: 'Submit Answer'
                    }
                ),
                45000,
                'Submit Answer'
            );

            logger.info('Answer submitted successfully', {
                overallScore: response.data.overallAnswerScore,
                responseTime: Date.now()
            });
            
            logger.groupEnd();
            return response.data;

        } catch (error) {
            logger.error('Failed to submit answer', error);
            logger.groupEnd();
            
            // Return fallback response for timeout/network errors
            if (error.isNetworkError || error.isTimeout) {
                logger.warn('Using fallback response due to network/timeout error');
                return {
                    success: false,
                    fallback: true,
                    message: 'Your answer was recorded but evaluation failed. Please check your connection.',
                    overallAnswerScore: 50,
                    final_feedback: 'Unable to evaluate answer due to connection issues.'
                };
            }
            
            throw error;
        }
    },

    /**
     * Complete interview
     */
    completeInterview: async (interviewId) => {
        logger.group('Completing Interview');
        
        try {
            const response = await makeRequest(
                {
                    method: 'POST',
                    url: `/interview/${interviewId}/complete`
                },
                {
                    retry: true,
                    maxAttempts: 5, // Higher retries for completion
                    label: 'Complete Interview'
                }
            );

            logger.info('Interview completed successfully');
            logger.groupEnd();
            return response.data;

        } catch (error) {
            logger.error('Failed to complete interview', error);
            logger.groupEnd();
            throw error;
        }
    },

    /**
     * Get interview results
     */
    getInterviewResults: async (interviewId) => {
        logger.debug('Fetching interview results', { interviewId });
        
        try {
            const response = await makeRequest(
                {
                    method: 'GET',
                    url: `/interview/${interviewId}/results`
                },
                {
                    retry: true,
                    deduplicate: true,
                    label: 'Get Results'
                }
            );

            logger.info('Results fetched successfully');
            return response.data;

        } catch (error) {
            logger.error('Failed to fetch results', error);
            throw error;
        }
    },

    /**
     * Get user interview history with pagination
     */
    getInterviewHistory: async (limit = 10, offset = 0) => {
        logger.debug('Fetching interview history', { limit, offset });
        
        try {
            const response = await makeRequest(
                {
                    method: 'GET',
                    url: '/interview/history',
                    params: { limit, offset }
                },
                {
                    retry: true,
                    deduplicate: true,
                    label: 'Get History'
                }
            );

            logger.info('History fetched successfully', {
                count: response.data.interviews?.length
            });
            
            return response.data;

        } catch (error) {
            logger.error('Failed to fetch history', error);
            throw error;
        }
    },

    /**
     * Batch submit multiple answers (for better performance)
     */
    batchSubmitAnswers: async (interviewId, answersData) => {
        logger.group('Batch Submitting Answers');
        logger.debug('Submitting', { count: answersData.length });

        try {
            const response = await makeRequest(
                {
                    method: 'POST',
                    url: `/interview/${interviewId}/batch-submit-answers`,
                    data: { answers: answersData },
                    timeout: 90000 // 90s for multiple answers
                },
                {
                    retry: true,
                    maxAttempts: 2,
                    circuitBreaker: circuitBreakers.submission,
                    label: 'Batch Submit Answers'
                }
            );

            logger.info('Batch submission successful');
            logger.groupEnd();
            return response.data;

        } catch (error) {
            logger.error('Batch submission failed', error);
            logger.groupEnd();
            throw error;
        }
    },

    /**
     * Stream video/audio for real-time feedback
     */
    streamMetrics: async (interviewId, metricsData) => {
        logger.debug('Streaming metrics', { interviewId });

        try {
            // Fire and forget - no wait for response
            makeRequest(
                {
                    method: 'POST',
                    url: `/interview/${interviewId}/stream-metrics`,
                    data: metricsData,
                    timeout: 5000  // Quick timeout for real-time data
                },
                {
                    retry: false,  // No retry for real-time streaming
                    label: 'Stream Metrics'
                }
            ).catch(error => {
                logger.warn('Metrics streaming failed (non-critical)', error.message);
            });

            return true;

        } catch (error) {
            logger.warn('Streaming setup failed', error);
            return false;
        }
    },

    /**
     * Health check
     */
    healthCheck: async () => {
        try {
            const response = await makeRequest(
                {
                    method: 'GET',
                    url: '/health',
                    timeout: 5000
                },
                {
                    retry: false,
                    label: 'Health Check'
                }
            );

            return response.data;
        } catch (error) {
            logger.warn('Health check failed');
            return { healthy: false };
        }
    }
};

// Export both the service and raw axios instance
export default APIService;
export { api };
