import { useEffect, useRef, useCallback, useState } from 'react';
import { createLogger } from '../utils/logger';

const logger = createLogger('FaceDetection');

/**
 * Production-Grade Face Detection Hook
 * 
 * Features:
 * - Low-light tolerance
 * - Partial visibility handling
 * - Confidence-based detection
 * - Graceful fallbacks
 * - Performance optimization
 *
 * If the face disappears for > 3 s  → onWarning() is called (show overlay).
 * If the face disappears for > 7 s  → onAutoSubmit() is called (end interview).
 *
 * Uses a lightweight detectionLoop via requestAnimationFrame that samples
 * every ~500 ms to keep CPU usage minimal.
 *
 * @param {React.RefObject} webcamRef  - ref to the <Webcam> component
 * @param {boolean}         isActive   - only run when true (answering phase)
 * @param {function}        onWarning      - called once when face missing ≥ 3s
 * @param {function}        onAutoSubmit   - called once when face missing ≥ 7s
 */
export const useFaceDetection = (webcamRef, isActive, onWarning, onAutoSubmit) => {
    const [isFaceVisible, setIsFaceVisible] = useState(true);
    const [secondsMissing, setSecondsMissing] = useState(0);
    const [detectionQuality, setDetectionQuality] = useState('good'); // good, partial, poor, none

    const rafRef          = useRef(null);
    const faceAbsentSince = useRef(null);   // timestamp when face was last lost
    const warnedRef       = useRef(false);  // have we already fired onWarning?
    const submittedRef    = useRef(false);  // have we already fired onAutoSubmit?
    const lastSampleRef   = useRef(0);      // throttle: only process every 500ms
    const landmarkerRef   = useRef(null);   // reuse landmark model if available
    const detectionHistoryRef = useRef([]); // rolling window for stability
    const MAX_HISTORY = 5; // 2.5 seconds of history at 500ms intervals

    // ── Load a lightweight face landmarker ────────────────────────────────
    const initLandmarker = useCallback(async () => {
        if (landmarkerRef.current) {
            logger.debug('Landmarker already initialized');
            return true;
        }
        
        logger.group('Initializing Face Detection');
        
        try {
            const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
            
            logger.debug('Loading vision tasks WASM');
            const filesetResolver = await FilesetResolver.forVisionTasks(
                // Use same version as useFaceAnalysis to prevent conflicts
                'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.15/wasm'
            );
            
            logger.debug('Creating FaceLandmarker instance');
            landmarkerRef.current = await FaceLandmarker.createFromOptions(filesetResolver, {
                baseOptions: {
                    modelAssetPath:
                        'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
                    // Use CPU delegate for consistency and reliability
                    delegate: 'CPU',
                },
                runningMode: 'VIDEO',
                numFaces: 1,
                // Minimal output — we only need presence, not blendshapes
                outputFaceBlendshapes: false,
            });
            
            logger.info('Landmarker initialized successfully');
            logger.groupEnd();
            return true;
        } catch (err) {
            logger.error('Landmarker initialization failed', err);
            logger.groupEnd();
            return false;
        }
    }, []);

    /**
     * Analyze face detection quality
     * Returns: { visible: boolean, quality: string, confidence: number }
     */
    const analyzeFaceQuality = useCallback((result) => {
        const hasFace = result.faceLandmarks && result.faceLandmarks.length > 0;
        
        if (!hasFace) {
            return { visible: false, quality: 'none', confidence: 0 };
        }

        const landmarks = result.faceLandmarks[0];
        const landmarkCount = landmarks.length;
        
        // MediaPipe provides 468 landmarks for full face
        // Calculate what percentage we're detecting
        const completeness = landmarkCount / 468;
        
        // Analyze landmark spread to detect partial occlusion
        const xCoords = landmarks.map(l => l.x);
        const yCoords = landmarks.map(l => l.y);
        const zCoords = landmarks.map(l => l.z);
        
        const xRange = Math.max(...xCoords) - Math.min(...xCoords);
        const yRange = Math.max(...yCoords) - Math.min(...yCoords);
        
        // Z-coordinate variance indicates depth/distance
        const zVariance = Math.abs(Math.max(...zCoords) - Math.min(...zCoords));
        
        // Calculate confidence score (0-100)
        let confidence = 0;
        
        // Landmark completeness (0-40 points)
        confidence += completeness * 40;
        
        // Face size in frame (0-30 points)
        const faceSize = (xRange + yRange) / 2;
        confidence += Math.min(faceSize * 100, 30);
        
        // Depth consistency (0-30 points)
        if (zVariance < 0.1) { // Face is roughly at same depth
            confidence += 30;
        } else if (zVariance < 0.2) {
            confidence += 15;
        }
        
        // Determine quality level
        let quality;
        if (confidence >= 80 && completeness >= 0.90) {
            quality = 'good';
        } else if (confidence >= 60 && completeness >= 0.75) {
            quality = 'partial';
        } else if (confidence >= 40) {
            quality = 'poor';
        } else {
            quality = 'none';
        }

        return { 
            visible: quality !== 'none', 
            quality, 
            confidence: Math.round(confidence),
            landmarkCount,
            completeness: Math.round(completeness * 100)
        };
    }, []);

    /**
     * Apply temporal smoothing to reduce flicker
     */
    const applyTemporalSmoothing = useCallback((currentDetection) => {
        // Add to history
        detectionHistoryRef.current.push(currentDetection);
        
        // Keep only recent history
        if (detectionHistoryRef.current.length > MAX_HISTORY) {
            detectionHistoryRef.current.shift();
        }

        // Need at least 3 samples for smoothing
        if (detectionHistoryRef.current.length < 3) {
            return currentDetection;
        }

        // Count visible vs not visible
        const visibleCount = detectionHistoryRef.current.filter(d => d.visible).length;
        const totalCount = detectionHistoryRef.current.length;
        
        // Require majority vote
        const majorityVisible = visibleCount > totalCount / 2;

        // Calculate average confidence
        const avgConfidence = detectionHistoryRef.current.reduce((sum, d) => sum + d.confidence, 0) / totalCount;

        return {
            ...currentDetection,
            visible: majorityVisible,
            confidence: Math.round(avgConfidence)
        };
    }, []);
    // ── Main detection loop ────────────────────────────────────────────────
    const startDetection = useCallback(async () => {
        logger.info('Starting face detection loop');
        
        const loaded = await initLandmarker();
        if (!loaded) {
            logger.error('Cannot start - landmarker failed to load');
            return;
        }

        faceAbsentSince.current = null;
        warnedRef.current       = false;
        submittedRef.current    = false;
        detectionHistoryRef.current = [];

        let sampleCount = 0;
        let facePresentCount = 0;
        let faceAbsentCount = 0;

        const loop = () => {
            if (!rafRef.current) {
                logger.debug('Loop stopped externally');
                return; // stopped externally
            }

            const now = performance.now();

            // Throttle to 2 fps — face-presence check doesn't need higher rate
            if (now - lastSampleRef.current >= 500) {
                lastSampleRef.current = now;
                sampleCount++;

                const video = webcamRef.current?.video;
                if (video && video.readyState >= 2 && !video.paused && landmarkerRef.current) {
                    try {
                        const result = landmarkerRef.current.detectForVideo(video, now);
                        
                        // Analyze face quality
                        const rawDetection = analyzeFaceQuality(result);
                        
                        // Apply temporal smoothing to reduce flicker
                        const smoothedDetection = applyTemporalSmoothing(rawDetection);
                        
                        // Update quality indicator
                        setDetectionQuality(smoothedDetection.quality);

                        // Log periodically
                        if (sampleCount % 10 === 0) { // Every 5 seconds
                            logger.debug('Detection status', {
                                sample: sampleCount,
                                quality: smoothedDetection.quality,
                                confidence: smoothedDetection.confidence,
                                landmarks: rawDetection.landmarkCount,
                                completeness: rawDetection.completeness + '%'
                            });
                        }

                        if (smoothedDetection.visible) {
                            facePresentCount++;
                            
                            // Face visible — reset counters
                            if (faceAbsentSince.current) {
                                const wasAbsentMs = Date.now() - faceAbsentSince.current;
                                logger.info('Face returned', {
                                    absentDuration: (wasAbsentMs/1000).toFixed(1) + 's',
                                    quality: smoothedDetection.quality
                                });
                            }
                            
                            faceAbsentSince.current = null;
                            warnedRef.current       = false;
                            submittedRef.current    = false;
                            setIsFaceVisible(true);
                            setSecondsMissing(0);
                            faceAbsentCount = 0;
                        } else {
                            faceAbsentCount++;
                            
                            // Face absent
                            if (!faceAbsentSince.current) {
                                faceAbsentSince.current = Date.now();
                                logger.warn('Face went out of frame', {
                                    quality: smoothedDetection.quality,
                                    confidence: smoothedDetection.confidence
                                });
                            }

                            const absentMs = Date.now() - faceAbsentSince.current;
                            const absentSec = Math.floor(absentMs / 1000);
                            setIsFaceVisible(false);
                            setSecondsMissing(absentSec);

                            // ── 3-second warning ──────────────────────────
                            if (absentMs >= 3000 && !warnedRef.current) {
                                warnedRef.current = true;
                                logger.warn('3s threshold reached - triggering warning', {
                                    absentDuration: absentSec + 's'
                                });
                                try { 
                                    onWarning?.(); 
                                } catch (e) {
                                    logger.error('Warning callback failed', e);
                                }
                            }

                             // ── 5-second auto-submit ──────────────────────
                             if (absentMs >= 5000 && !submittedRef.current) {
                                 submittedRef.current = true;
                                 logger.error('5s threshold reached - triggering auto-submit', {
                                     absentDuration: absentSec + 's'
                                 });
                                 try { 
                                     onAutoSubmit?.(); 
                                 } catch (e) {
                                     logger.error('Auto-submit callback failed', e);
                                 }
                                 // Stop the loop — interview is ending
                                 if (rafRef.current) {
                                     cancelAnimationFrame(rafRef.current);
                                     rafRef.current = null;
                                 }
                                 logger.info('Detection loop terminated');
                                 return;
                             }
                        }
                    } catch (err) {
                        // Silent — video frame decode errors are transient
                        if (sampleCount % 20 === 0) {
                            logger.warn('Frame processing error', { error: err.message });
                        }
                    }
                }
            }

            rafRef.current = requestAnimationFrame(loop);
        };

        rafRef.current = requestAnimationFrame(loop);
        logger.info('Detection loop started successfully');
    }, [webcamRef, initLandmarker, analyzeFaceQuality, applyTemporalSmoothing, onWarning, onAutoSubmit]);

    const stopDetection = useCallback(() => {
        logger.info('Stopping face detection');
        
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
        
        faceAbsentSince.current = null;
        warnedRef.current       = false;
        submittedRef.current    = false;
        detectionHistoryRef.current = [];
        setIsFaceVisible(true);
        setSecondsMissing(0);
        setDetectionQuality('good');
    }, []);

    // ── Lifecycle: start/stop with isActive ───────────────────────────────
    useEffect(() => {
        if (isActive) {
            startDetection();
        } else {
            stopDetection();
        }
        return () => stopDetection();
    // onWarning / onAutoSubmit are stable refs from parent via useCallback
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isActive]);

    return { 
        isFaceVisible, 
        secondsMissing, 
        detectionQuality, 
        stopDetection 
    };
};
