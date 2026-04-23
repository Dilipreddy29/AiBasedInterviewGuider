import { useState, useRef, useCallback } from 'react';
import { calculatePostureScore } from '../utils/scoreHelpers';

/**
 * Custom hook for posture analysis using Face-API.js landmarks
 * Switched from MediaPipe Pose to Face-API landmarks due to WASM compatibility issues
 * Uses face landmark positions to estimate head tilt and posture
 */
export const usePostureAnalysis = (webcamRef) => {
     const [postureLabel, setPostureLabel] = useState('Awaiting Detection');
     const [postureScore, setPostureScore] = useState(0); // START AT 0 - only give score when face detected

     const intervalRef     = useRef(null);
     const smoothedRef     = useRef(0);
     const postureScoreRef = useRef(0);  // Start at 0, not 75
     const postureLabelRef = useRef('Awaiting Detection'); // Start with awaiting message
     const labelCounterRef = useRef({ label: '', count: 0 });
     const faceApiRef      = useRef(null);
     const modelsLoadedRef = useRef(false);
     const detectionCountRef = useRef(0);  // Track how many frames face was detected

    const EMA_ALPHA      = 0.15;
    const HYSTERESIS_MIN = 3;

    const computeLabel = (score) => {
        if (score >= 80) return 'Excellent';
        if (score >= 65) return 'Good';
        if (score >= 45) return 'Fair';
        return 'Poor';
    };

    const loadFaceAPI = async () => {
        if (modelsLoadedRef.current) {
            console.log('[usePostureAnalysis] Face-API already loaded');
            return true;
        }
        
        console.log('[usePostureAnalysis] ═══════════════════════════════════');
        console.log('[usePostureAnalysis] Initializing Face-API for Posture');
        console.log('[usePostureAnalysis] ═══════════════════════════════════');
        
        try {
            const faceapi = await import('face-api.js');
            faceApiRef.current = faceapi;
            
            const MODEL_URL = '/models';
            
            console.log('[usePostureAnalysis] Loading models from:', MODEL_URL);
            
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL)
            ]);
            
            modelsLoadedRef.current = true;
            console.log('[usePostureAnalysis] ✅ Face-API models loaded successfully');
            return true;
        } catch (error) {
            console.error('[usePostureAnalysis] ❌ Face-API load failed:', error);
            console.error('[usePostureAnalysis] Error details:', {
                name: error.name,
                message: error.message,
                stack: error.stack
            });
            console.error('[usePostureAnalysis] This is usually due to:');
            console.error('  1. Model files not in public/models folder');
            console.error('  2. Network issues loading models');
            console.error('  3. Browser compatibility issues');
            return false;
        }
    };

     const startPostureAnalysis = useCallback(async () => {
         console.log('[usePostureAnalysis] Starting posture analysis...');
         
         try {
             const loaded = await loadFaceAPI();
             if (!loaded) {
                  console.warn('[usePostureAnalysis] ⚠️ Face-API failed to load. Using fallback values.');
                  console.warn('[usePostureAnalysis] Posture tracking will not be available.');
                  smoothedRef.current = 0;
                  postureScoreRef.current = 0;
                  postureLabelRef.current = 'Detection Failed';
                  setPostureScore(0);
                  setPostureLabel('Detection Failed');
                  return;
              }
          } catch (e) {
              console.error('[usePostureAnalysis] Face-API loader error:', e);
              smoothedRef.current = 0;
              postureScoreRef.current = 0;
              postureLabelRef.current = 'Detection Failed';
              setPostureScore(0);
              setPostureLabel('Detection Failed');
              return;
          }

          smoothedRef.current = 0;
          postureScoreRef.current = 0;
          postureLabelRef.current = 'Analyzing...';
          labelCounterRef.current = { label: '', count: 0 };
          detectionCountRef.current = 0;  // Reset detection count at start
          setPostureScore(0);
          setPostureLabel('Analyzing...');
         
         console.log('[usePostureAnalysis] IMPROVED: Starting interval (500ms - was 1000ms)...');

         let intervalCount = 0;
         const faceapi = faceApiRef.current;
         
         // IMPROVED: Changed from 1000ms to 500ms for more responsive real-time feedback
         intervalRef.current = setInterval(async () => {
             intervalCount++;
             
             const video = webcamRef.current?.video;
             
             if (!video || video.readyState !== 4) {
                 if (intervalCount % 20 === 0) {
                     console.warn(`[usePostureAnalysis] Interval ${intervalCount}: Video not ready`);
                 }
                 return;
             }

             try {
                 // Detect face and get landmarks
                 const detection = await faceapi
                     .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
                     .withFaceLandmarks();

                 if (detection) {
                      detectionCountRef.current++;
                      const landmarks = detection.landmarks;
                      
                      // Get key facial landmarks
                      const leftEye = landmarks.getLeftEye();
                      const rightEye = landmarks.getRightEye();
                      const nose = landmarks.getNose();
                      const jawline = landmarks.getJawOutline();
                      
                      // Calculate head tilt using eye positions
                      const leftEyeCenter = leftEye.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
                      leftEyeCenter.x /= leftEye.length;
                      leftEyeCenter.y /= leftEye.length;
                      
                      const rightEyeCenter = rightEye.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
                      rightEyeCenter.x /= rightEye.length;
                      rightEyeCenter.y /= rightEye.length;
                      
                      // Calculate tilt angle
                      const headTilt = Math.abs(leftEyeCenter.y - rightEyeCenter.y) / video.videoHeight;
                      
                      // Calculate face centering (nose position relative to frame center)
                      const noseTip = nose[3];
                      const noseOffset = Math.abs(noseTip.x / video.videoWidth - 0.5);
                      
                      // Calculate head vertical position (should be in upper-middle third)
                      const noseVertical = noseTip.y / video.videoHeight;
                      const verticalScore = noseVertical > 0.2 && noseVertical < 0.6 ? 1 : 0.5;
                      
                      // Estimate shoulder alignment from jaw width and angle
                      const leftJaw = jawline[0];
                      const rightJaw = jawline[16];
                      const shoulderDiff = Math.abs(leftJaw.y - rightJaw.y) / video.videoHeight;
                      
                      // Calculate posture score
                      const rawScore = calculatePostureScore({ 
                          shoulderDiff: shoulderDiff * 2, // amplify for sensitivity
                          headTilt: headTilt * 5, // amplify for sensitivity
                          noseOffset: noseOffset * 2
                      });
                      
                      // Apply vertical position modifier
                      const finalScore = Math.round(rawScore * verticalScore);

                      // CRITICAL FIX: Only give posture score if face detected for minimum time
                      // IMPROVED: Reduced from 2 to 1 detection since interval is now 500ms (was 1000ms)
                      // Minimum: 1 detection = ~1 second at 500ms interval (responsive feedback)
                      let displayScore = 0;
                      let newLabel = 'Awaiting Detection';
                      
                      if (detectionCountRef.current >= 1) {
                          // Apply exponential moving average
                          smoothedRef.current = smoothedRef.current * (1 - EMA_ALPHA) + finalScore * EMA_ALPHA;
                          displayScore = Math.round(smoothedRef.current);
                          newLabel = computeLabel(displayScore);
                      } else {
                          // Not enough detections yet
                          displayScore = 0;
                          newLabel = 'Analyzing...';
                      }

                      // Update both state AND ref (ref avoids closure issues)
                      postureScoreRef.current = displayScore;
                      setPostureScore(displayScore);

                      const lc = labelCounterRef.current;

                      if (newLabel === lc.label) {
                          lc.count++;
                      } else {
                          lc.label = newLabel;
                          lc.count = 1;
                      }

                      if (lc.count >= HYSTERESIS_MIN) {
                          postureLabelRef.current = lc.label;
                          setPostureLabel(lc.label);
                      }
                      
                      if (intervalCount % 20 === 0) {
                          console.log(`[usePostureAnalysis] Frame ${intervalCount}: score=${displayScore}, label=${newLabel}, detections=${detectionCountRef.current}`);
                      }
                   } else {
                       // No face detected - reset to 0 score
                       postureScoreRef.current = 0;
                       setPostureScore(0);
                       postureLabelRef.current = 'No Face Detected';
                       setPostureLabel('No Face Detected');
                       
                       if (intervalCount % 20 === 0) {
                           console.warn(`[usePostureAnalysis] Interval ${intervalCount}: No face detected`);
                       }
                   }
             } catch (err) {
                 if (intervalCount % 40 === 0) {
                     console.warn(`[usePostureAnalysis] Interval ${intervalCount}: Analysis error:`, err.message);
                 }
             }
         }, 500);  // IMPROVED: Changed from 1000ms to 500ms
         
         console.log('[usePostureAnalysis] ✅ Posture analysis started');
     }, [webcamRef]);

    const stopPostureAnalysis = useCallback(() => {
        // Use refs for accurate values (avoids stale closure issues)
        const finalScore = postureScoreRef.current;
        const finalLabel = postureLabelRef.current;
        
        console.log('[usePostureAnalysis] Stopping posture analysis');
        console.log('[usePostureAnalysis] Final score:', finalScore);
        console.log('[usePostureAnalysis] Final label:', finalLabel);
        
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
            console.log('[usePostureAnalysis] ✅ Interval cleared');
        }
    }, []); // No dependencies needed - uses refs

    // Getter function to always get current score (avoids closure issues)
    const getPostureScore = useCallback(() => postureScoreRef.current, []);
    const getPostureLabel = useCallback(() => postureLabelRef.current, []);

    return { 
        startPostureAnalysis, 
        stopPostureAnalysis, 
        postureLabel, 
        postureScore,
        getPostureScore,  // Use this in callbacks to avoid stale closures
        getPostureLabel   // Use this in callbacks to avoid stale closures
    };
};
