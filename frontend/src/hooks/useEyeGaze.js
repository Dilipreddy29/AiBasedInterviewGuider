import { useEffect, useRef, useState } from 'react';

/**
 * Head Rotation Detection Hook - SIMPLER APPROACH
 * 
 * Instead of tracking eye gaze, we detect head rotation using face landmarks.
 * This is much more reliable for detecting when user looks away from camera.
 * 
 * @param {React.RefObject} webcamRef - ref to the <Webcam> component
 * @param {boolean} isActive - only run when true (answering phase)
 * @returns { headTurned, turnDirection }
 */
export const useEyeGaze = (webcamRef, isActive) => {
    const [headTurned, setHeadTurned] = useState(false);
    const [turnDirection, setTurnDirection] = useState('center');

    const rafRef = useRef(null);
    const landmarkerRef = useRef(null);
    const lastSampleRef = useRef(0);

    // Initialize landmarker once
    useEffect(() => {
        const initLandmarker = async () => {
            if (landmarkerRef.current) {
                console.log('[useHeadRotation] Landmarker already initialized');
                return;
            }

            try {
                console.log('[useHeadRotation] Loading MediaPipe FaceLandmarker...');
                const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');

                const filesetResolver = await FilesetResolver.forVisionTasks(
                    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.15/wasm'
                );

                landmarkerRef.current = await FaceLandmarker.createFromOptions(filesetResolver, {
                    baseOptions: {
                        modelAssetPath:
                            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
                        delegate: 'CPU',
                    },
                    runningMode: 'VIDEO',
                    numFaces: 1,
                    outputFaceBlendshapes: false,
                });

                console.log('[useHeadRotation] ✅ FaceLandmarker initialized');
            } catch (err) {
                console.error('[useHeadRotation] Failed to load:', err.message);
            }
        };

        initLandmarker();
    }, []);

    // Detect head rotation from face landmarks
    const detectHeadRotation = (landmarks) => {
        try {
            if (!landmarks || landmarks.length < 468) {
                return { isTurned: false, direction: 'center' };
            }

            // Key face points for head rotation detection
            const nose = landmarks[10];           // Nose tip
            const leftCheek = landmarks[205];      // Left cheek
            const rightCheek = landmarks[425];     // Right cheek
            const leftEye = landmarks[133];        // Left eye outer corner
            const rightEye = landmarks[362];       // Right eye outer corner

            // Calculate face center (average of key points)
            const faceWidth = Math.abs(rightCheek.x - leftCheek.x);
            const noseCenterX = nose.x;
            const faceCenterX = (leftCheek.x + rightCheek.x) / 2;

            // Calculate horizontal offset of nose from face center
            const noseOffsetFromCenter = Math.abs(noseCenterX - faceCenterX);
            const normalizedOffset = (noseOffsetFromCenter / (faceWidth / 2)) * 100;

            // Determine direction
            let direction = 'center';
            let isTurned = false;

            if (normalizedOffset > 25) {
                direction = noseCenterX < faceCenterX ? 'left' : 'right';
                isTurned = true;
            }

            console.log(`[useHeadRotation] offset=${normalizedOffset.toFixed(1)}, direction=${direction}, turned=${isTurned}`);

            return { isTurned, direction, offset: normalizedOffset };
        } catch (err) {
            console.warn('[useHeadRotation] Error:', err.message);
            return { isTurned: false, direction: 'center', offset: 0 };
        }
    };

    // Main detection loop
    useEffect(() => {
        if (!isActive) {
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
            setHeadTurned(false);
            setTurnDirection('center');
            return;
        }

        console.log('[useHeadRotation] Starting head rotation detection');

        let frameCount = 0;

        const detectRotation = () => {
            const now = performance.now();

            // Sample every 100ms
            if (now - lastSampleRef.current < 100) {
                rafRef.current = requestAnimationFrame(detectRotation);
                return;
            }

            lastSampleRef.current = now;
            frameCount++;

            const video = webcamRef.current?.video;

            if (!video || video.readyState < 2 || video.paused || !landmarkerRef.current) {
                rafRef.current = requestAnimationFrame(detectRotation);
                return;
            }

            try {
                const result = landmarkerRef.current.detectForVideo(video, now);

                if (result.faceLandmarks && result.faceLandmarks.length > 0) {
                    const landmarks = result.faceLandmarks[0];
                    const { isTurned, direction } = detectHeadRotation(landmarks);

                    setHeadTurned(isTurned);
                    setTurnDirection(direction);

                    if (frameCount % 5 === 0) {
                        console.log(`[useHeadRotation] Frame ${frameCount}: turned=${isTurned}, direction=${direction}`);
                    }
                }
            } catch (err) {
                if (frameCount % 20 === 0) {
                    console.error('[useHeadRotation] Detection error:', err.message);
                }
            }

            rafRef.current = requestAnimationFrame(detectRotation);
        };

        rafRef.current = requestAnimationFrame(detectRotation);

        return () => {
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
        };
    }, [isActive, webcamRef]);

    return {
        headTurned,      // boolean - true if head is turned
        turnDirection,   // 'left', 'right', 'center'
    };
};


