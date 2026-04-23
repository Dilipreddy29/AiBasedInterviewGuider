import { useState, useRef, useCallback } from 'react';

/**
 * Custom hook for face analysis using Face-API.js
 * Switched from MediaPipe to Face-API.js due to WASM compatibility issues
 * Face-API.js is more stable and doesn't have Module.arguments errors
 */
export const useFaceAnalysis = (webcamRef, canvasRef) => {
      const [currentEmotion, setCurrentEmotion] = useState('Awaiting Face');
      const [facialScore, setFacialScore] = useState(0); // START AT 0 - only give score when face detected
     
             const intervalRef = useRef(null);
       const scoreHistoryRef = useRef([]);
       const modelsLoadedRef = useRef(false);
       const faceApiRef = useRef(null);
       const facialScoreRef = useRef(0);   // Start at 0, not 70
       const currentEmotionRef = useRef('Awaiting Face'); // Start with awaiting message
       const consecutiveFailuresRef = useRef(0);  // Track consecutive detection failures
       const faceDetectionCountRef = useRef(0);  // Track how many frames face was detected

    const initFaceAPI = async () => {
        if (modelsLoadedRef.current) {
            console.log('[useFaceAnalysis] Face-API already initialized');
            return true;
        }
        
        console.log('[useFaceAnalysis] ═══════════════════════════════════════');
        console.log('[useFaceAnalysis] Initializing Face-API.js');
        console.log('[useFaceAnalysis] ═══════════════════════════════════════');
        
        try {
            // Dynamically import face-api.js to avoid SSR issues
            const faceapi = await import('face-api.js');
            faceApiRef.current = faceapi;
            
            const MODEL_URL = '/models'; // Public folder in Vite
            
            console.log('[useFaceAnalysis] Loading models from:', MODEL_URL);
            
            // Load only the models we need for better performance
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL)
            ]);
            
            modelsLoadedRef.current = true;
            console.log('[useFaceAnalysis] ✅ Face-API models loaded successfully');
            return true;
        } catch (error) {
            console.error('[useFaceAnalysis] ❌ Face-API failed to load:', error);
            console.error('[useFaceAnalysis] Error details:', {
                name: error.name,
                message: error.message,
                stack: error.stack
            });
            console.error('[useFaceAnalysis] Make sure model files are in public/models folder');
            setCurrentEmotion('Analysis Unavailable');
            setFacialScore(70);
            return false;
        }
    };

    const startFaceAnalysis = useCallback(async () => {
        console.log('[useFaceAnalysis] Starting face analysis...');
        
        const loaded = await initFaceAPI();
        if (!loaded) {
            console.error('[useFaceAnalysis] ❌ Cannot start analysis - models failed to load');
            // Set fallback values so UI still works
            setFacialScore(70);
            setCurrentEmotion('Analysis Unavailable');
            return;
        }
        
        scoreHistoryRef.current = [];
         console.log('[useFaceAnalysis] Score history reset');
         faceDetectionCountRef.current = 0;  // Reset face detection counter at start
        
        let frameCount = 0;
        let successfulDetections = 0;
        const faceapi = faceApiRef.current;

        // Run analysis every 500ms for better performance
        intervalRef.current = setInterval(async () => {
            const video = webcamRef.current?.video;
            const canvas = canvasRef.current;
            
            if (!video || video.readyState < 2 || video.paused) {
                return;
            }

            frameCount++;
            
            try {
                // Detect face with expressions
                const detection = await faceapi
                    .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
                    .withFaceLandmarks()
                    .withFaceExpressions();

                if (detection) {
                     successfulDetections++;
                     faceDetectionCountRef.current++;
                     const expressions = detection.expressions;
                     
                     // Calculate emotion and score based on expressions
                     let emotion = 'Focused';
                     let rawScore = 75;
                     
                     // Find dominant expression
                     const maxExpression = Object.entries(expressions).reduce((max, curr) => 
                         curr[1] > max[1] ? curr : max
                     );
                     
                     const [expressionName, confidence] = maxExpression;
                     
                     // Map expressions to emotions and scores
                     if (expressionName === 'happy' && confidence > 0.5) {
                         emotion = 'Positive & Engaged';
                         rawScore = 90;
                     } else if (expressionName === 'neutral' && confidence > 0.5) {
                         emotion = 'Focused';
                         rawScore = 80;
                     } else if (expressionName === 'surprised' && confidence > 0.3) {
                         emotion = 'Engaged';
                         rawScore = 85;
                     } else if (expressionName === 'sad' || expressionName === 'angry' || expressionName === 'fearful') {
                         emotion = 'Stressed';
                         rawScore = 50;
                     } else if (expressionName === 'disgusted') {
                         emotion = 'Distracted';
                         rawScore = 40;
                     }
                     
                      // Check eye landmarks for eye contact (looking at camera)
                      // NOTE: Eye gaze tracking is now handled by useEyeGaze hook
                      // This is kept for future enhancement but disabled for now

                      scoreHistoryRef.current.push(rawScore);
                      currentEmotionRef.current = emotion;
                     setCurrentEmotion(emotion);
                    
                    if (frameCount % 5 === 0) {
                        console.log(`[useFaceAnalysis] Frame ${frameCount}: emotion="${emotion}" score=${rawScore} confidence=${(confidence * 100).toFixed(0)}%`);
                    }
                    
                    // Draw detection box on canvas if available - wrap in try-catch to prevent Box errors
                    if (canvas) {
                        try {
                            const displaySize = { width: video.videoWidth, height: video.videoHeight };
                            faceapi.matchDimensions(canvas, displaySize);
                            const resizedDetection = faceapi.resizeResults(detection, displaySize);
                            canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
                            faceapi.draw.drawDetections(canvas, resizedDetection);
                        } catch (drawError) {
                            // Silently ignore drawing errors - they don't affect detection
                        }
                    }
                } else {
                     // No face detected — clear score and set warning
                     scoreHistoryRef.current.push(0);
                     currentEmotionRef.current = 'No Face Detected';
                     facialScoreRef.current = 0;
                     setCurrentEmotion('No Face Detected');
                     setFacialScore(0); // Immediately drop to 0 when no face
                     
                     if (frameCount % 10 === 0) {
                         console.warn(`[useFaceAnalysis] Frame ${frameCount}: No face detected`);
                     }
                 }

                 // Keep rolling window of last 20 frames
                 if (scoreHistoryRef.current.length > 20) {
                     scoreHistoryRef.current.shift();
                 }

                 // CRITICAL FIX: Only give facial score if face has been detected for minimum time
                 // Minimum: 2 detections = ~1 second at 500ms interval
                 if (faceDetectionCountRef.current >= 2) {
                     // Face detected for minimum time - calculate score
                     const nonZeroScores = scoreHistoryRef.current.filter(s => s > 0);
                     if (nonZeroScores.length > 0) {
                         const avg = Math.round(
                             nonZeroScores.reduce((a, b) => a + b, 0) / nonZeroScores.length
                         );
                         facialScoreRef.current = avg;
                         setFacialScore(avg);
                     } else {
                         facialScoreRef.current = 0;
                         setFacialScore(0); // All scores are 0 = no face detected
                     }
                 } else {
                     // Face not detected long enough yet
                     facialScoreRef.current = 0;
                     setFacialScore(0);
                 }

             } catch (error) {
                 // Gracefully handle Face-API errors - suppress noisy logs during normal operation
                 scoreHistoryRef.current.push(0);
                 consecutiveFailuresRef.current++;
                 
                 // Only log errors on first occurrence or every 30 frames to avoid spam
                 if (consecutiveFailuresRef.current === 1 || frameCount % 30 === 0) {
                     console.warn(`[useFaceAnalysis] Frame ${frameCount}: Detection error (${consecutiveFailuresRef.current} consecutive)`);
                 }
                 
                 // Reset failure counter if we eventually succeed
                 if (error.message?.includes('No face')) {
                     facialScoreRef.current = 0;
                     setFacialScore(0);
                 }
             }
        }, 500); // Run every 500ms
        
        console.log('[useFaceAnalysis] ✅ Analysis loop started (interval-based)');

    }, [webcamRef, canvasRef]);

    const stopFaceAnalysis = useCallback(() => {
        // Use refs for accurate values (avoids stale closure issues)
        const finalScore = facialScoreRef.current;
        const finalEmotion = currentEmotionRef.current;
        
        console.log('[useFaceAnalysis] Stopping face analysis');
        console.log('[useFaceAnalysis] Final score:', finalScore);
        console.log('[useFaceAnalysis] Final emotion:', finalEmotion);
        
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
            console.log('[useFaceAnalysis] ✅ Interval cleared');
        }
    }, []); // No dependencies needed - uses refs

    // Getter functions to always get current values (avoids closure issues)
    const getFacialScore = useCallback(() => facialScoreRef.current, []);
    const getCurrentEmotion = useCallback(() => currentEmotionRef.current, []);

     return { 
         startFaceAnalysis, 
         stopFaceAnalysis, 
         currentEmotion, 
         facialScore,
         getFacialScore,     // Use this in callbacks to avoid stale closures
         getCurrentEmotion   // Use this in callbacks to avoid stale closures
     };
};
