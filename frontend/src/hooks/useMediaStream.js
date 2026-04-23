/**
 * Production-Grade Media Stream Hook
 * 
 * Features:
 * - Automatic reconnection on device failures
 * - Tab switching / page visibility handling
 * - Track health monitoring
 * - Graceful degradation
 * - Memory leak prevention
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { createLogger } from '../utils/logger';

const logger = createLogger('MediaStream');

const STREAM_CONFIG = {
    video: {
        facingMode: 'user',
        width: { ideal: 1280, max: 1920 },
        height: { ideal: 720, max: 1080 },
        frameRate: { ideal: 30, max: 60 }
    },
    audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 48000
    }
};

const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAY = 2000; // ms

export function useMediaStream() {
    const [stream, setStream] = useState(null);
    const [error, setError] = useState(null);
    const [isConnecting, setIsConnecting] = useState(false);
    const [deviceStatus, setDeviceStatus] = useState({
        camera: 'unknown',
        microphone: 'unknown'
    });

    const streamRef = useRef(null);
    const reconnectAttemptsRef = useRef(0);
    const reconnectTimerRef = useRef(null);
    const trackEndHandlersRef = useRef([]);

    /**
     * Cleanup existing stream
     */
    const cleanup = useCallback(() => {
        logger.debug('Cleaning up stream');

        // Remove track end handlers
        trackEndHandlersRef.current.forEach(({ track, handler }) => {
            track.removeEventListener('ended', handler);
        });
        trackEndHandlersRef.current = [];

        // Stop all tracks
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => {
                track.stop();
                logger.debug('Track stopped', { kind: track.kind, label: track.label });
            });
            streamRef.current = null;
        }

        // Clear reconnect timer
        if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current);
            reconnectTimerRef.current = null;
        }

        setStream(null);
    }, []);

    /**
     * Monitor track health and handle ending
     */
    const monitorTracks = useCallback((mediaStream) => {
        const tracks = mediaStream.getTracks();

        tracks.forEach(track => {
            // Log track info
            logger.info('Track active', {
                kind: track.kind,
                label: track.label,
                state: track.readyState,
                muted: track.muted,
                enabled: track.enabled
            });

            // Monitor track ending
            const handleEnded = () => {
                logger.warn('Track ended unexpectedly', {
                    kind: track.kind,
                    label: track.label
                });

                // Update device status
                setDeviceStatus(prev => ({
                    ...prev,
                    [track.kind === 'video' ? 'camera' : 'microphone']: 'disconnected'
                }));

                // Attempt reconnection
                logger.info('Attempting to reconnect stream...');
                reconnectStream();
            };

            track.addEventListener('ended', handleEnded);
            trackEndHandlersRef.current.push({ track, handler: handleEnded });

            // Monitor mute/unmute
            track.addEventListener('mute', () => {
                logger.warn('Track muted', { kind: track.kind });
            });

            track.addEventListener('unmute', () => {
                logger.info('Track unmuted', { kind: track.kind });
            });
        });
    }, []);

    /**
     * Initialize media stream
     */
    const initStream = useCallback(async (constraints = STREAM_CONFIG) => {
        logger.group('Initializing Media Stream');
        setIsConnecting(true);
        setError(null);

        try {
            // Check for getUserMedia support
            if (!navigator?.mediaDevices?.getUserMedia) {
                throw new Error('getUserMedia not supported in this browser');
            }

            logger.info('Requesting media permissions', constraints);

            const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);

            logger.info('Media stream obtained', {
                audio: mediaStream.getAudioTracks().length,
                video: mediaStream.getVideoTracks().length
            });

            // Validate tracks
            const audioTracks = mediaStream.getAudioTracks();
            const videoTracks = mediaStream.getVideoTracks();

            if (audioTracks.length === 0) {
                throw new Error('No audio track available');
            }

            if (videoTracks.length === 0) {
                throw new Error('No video track available');
            }

            if (audioTracks[0].readyState !== 'live') {
                throw new Error(`Audio track not live: ${audioTracks[0].readyState}`);
            }

            if (videoTracks[0].readyState !== 'live') {
                throw new Error(`Video track not live: ${videoTracks[0].readyState}`);
            }

            logger.info('All tracks validated successfully');

            // Update device status
            setDeviceStatus({
                camera: 'active',
                microphone: 'active'
            });

            // Monitor track health
            monitorTracks(mediaStream);

            // Store and return stream
            streamRef.current = mediaStream;
            setStream(mediaStream);
            setIsConnecting(false);
            reconnectAttemptsRef.current = 0;

            logger.groupEnd();
            return mediaStream;

        } catch (err) {
            logger.error('Failed to initialize stream', err);

            let errorMessage = 'Failed to access camera/microphone';

            switch (err.name) {
                case 'NotAllowedError':
                    errorMessage = 'Camera/microphone access denied. Please allow permissions.';
                    setDeviceStatus({ camera: 'denied', microphone: 'denied' });
                    break;

                case 'NotFoundError':
                    errorMessage = 'Camera or microphone not found. Please connect devices.';
                    setDeviceStatus({ camera: 'not-found', microphone: 'not-found' });
                    break;

                case 'NotReadableError':
                    errorMessage = 'Camera/microphone in use by another application.';
                    setDeviceStatus({ camera: 'busy', microphone: 'busy' });
                    break;

                case 'OverconstrainedError':
                    errorMessage = 'Camera does not meet requirements. Try different settings.';
                    setDeviceStatus({ camera: 'incompatible', microphone: 'unknown' });
                    break;

                case 'TypeError':
                    errorMessage = 'Invalid media constraints.';
                    break;

                default:
                    errorMessage = err.message || errorMessage;
            }

            setError(errorMessage);
            setIsConnecting(false);
            logger.groupEnd();
            throw err;
        }
    }, [monitorTracks]);

    /**
     * Reconnect stream on failure
     */
    const reconnectStream = useCallback(async () => {
        if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
            const errorMsg = 'Maximum reconnection attempts reached';
            logger.error(errorMsg);
            setError(errorMsg);
            return;
        }

        reconnectAttemptsRef.current++;
        const delay = RECONNECT_DELAY * reconnectAttemptsRef.current;

        logger.warn(`Reconnecting stream (attempt ${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS}) in ${delay}ms`);

        reconnectTimerRef.current = setTimeout(async () => {
            try {
                cleanup();
                await initStream();
                logger.info('Stream reconnected successfully');
            } catch (err) {
                logger.error('Reconnection failed', err);
                // Will try again on next track end
            }
        }, delay);
    }, [cleanup, initStream]);

    /**
     * Manually restart stream
     */
    const restartStream = useCallback(async () => {
        logger.info('Manually restarting stream');
        reconnectAttemptsRef.current = 0;
        cleanup();
        return initStream();
    }, [cleanup, initStream]);

    /**
     * Check if stream is healthy
     */
    const isStreamHealthy = useCallback(() => {
        if (!streamRef.current) return false;

        const tracks = streamRef.current.getTracks();
        
        return tracks.every(track => 
            track.readyState === 'live' && 
            track.enabled
        );
    }, []);

    // Handle page visibility
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                logger.info('Page hidden - stream may pause');
            } else {
                logger.info('Page visible - checking stream health');
                
                if (streamRef.current && !isStreamHealthy()) {
                    logger.warn('Stream unhealthy after visibility change - reconnecting');
                    reconnectStream();
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [isStreamHealthy, reconnectStream]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            logger.info('Component unmounting - cleaning up stream');
            cleanup();
        };
    }, [cleanup]);

    return {
        stream,
        error,
        isConnecting,
        deviceStatus,
        initStream,
        restartStream,
        cleanup,
        isStreamHealthy
    };
}

export default useMediaStream;
