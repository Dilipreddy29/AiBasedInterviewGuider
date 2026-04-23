import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import Timer from '../components/Timer';
import { useFaceAnalysis } from '../hooks/useFaceAnalysis';
import { usePostureAnalysis } from '../hooks/usePostureAnalysis';
import { useVoiceAnalysis } from '../hooks/useVoiceAnalysis';
import { useLiveTranscription } from '../hooks/useLiveTranscription';
import { useRecorder } from '../hooks/useRecorder';
import { useFaceDetection } from '../hooks/useFaceDetection';
import { useEyeGaze } from '../hooks/useEyeGaze';
import { createLogger } from '../utils/logger';
import { sanitizePayload } from '../utils/sanitizePayload';

const logger = createLogger('InterviewRoom');

// ─────────────────────────────────────────────────────────────
//  CONSTANTS — FIX #1: These were undefined, causing runtime crash
// ─────────────────────────────────────────────────────────────
const PREP_DURATION   = 30; // seconds to read the question
const ANSWER_DURATION = 60; // seconds to answer

// ─────────────────────────────────────────────────────────────
//  PHASE STATE MACHINE
// ─────────────────────────────────────────────────────────────
const PHASE = {
    LOADING:    'loading',
    PREPARING:  'preparing',
    TRANSITION: 'transitioning',
    ANSWERING:  'answering',
    SUBMITTING: 'submitting',
    PROCESSING: 'processing',
    ERROR:      'error'
};

// ─────────────────────────────────────────────────────────────
//  ANIMATION VARIANTS
// ─────────────────────────────────────────────────────────────
const ANIMS = {
    fadeIn:      { initial: { opacity: 0 },              animate: { opacity: 1 },             exit: { opacity: 0 } },
    slideUp:     { initial: { y: 20, opacity: 0 },       animate: { y: 0, opacity: 1 },       exit: { y: -20, opacity: 0 } },
    zoomIn:      { initial: { scale: 0.9, opacity: 0 },  animate: { scale: 1, opacity: 1 },   exit: { scale: 1.1, opacity: 0 } },
    perspective: { initial: { rotateX: 10, y: 50, opacity: 0 }, animate: { rotateX: 0, y: 0, opacity: 1 }, exit: { rotateX: -10, y: -50, opacity: 0 } }
};

// ─────────────────────────────────────────────────────────────
//  FaceOverlay — Premium CSS glow ring (no framer-motion infinite loops)
// ─────────────────────────────────────────────────────────────
const FaceOverlay = ({ isAnswering }) => (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
        <div className={`face-glow-ring ${isAnswering ? 'is-recording' : ''} flex items-center justify-center relative`}>
            {!isAnswering && (
                <p className="text-[10px] uppercase tracking-[0.2em] text-gold-accent/70 font-bold text-center px-6">
                    Align Face with Marker
                </p>
            )}
        </div>
    </div>
);

// ─────────────────────────────────────────────────────────────
//  OutOfFrameWarning — shown when face absent 3-7s
// ─────────────────────────────────────────────────────────────
const OutOfFrameWarning = ({ secondsMissing, autoSubmitAt = 7 }) => {
    const remaining = Math.max(0, autoSubmitAt - secondsMissing);
    const isUrgent  = secondsMissing >= 5;
    return (
        <motion.div
            key="out-of-frame"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className={`absolute top-0 inset-x-0 z-50 flex flex-col items-center justify-center py-4 px-6
                        ${isUrgent ? 'bg-red-900/90' : 'bg-amber-900/85'} backdrop-blur-sm`}
        >
            <div className="flex items-center gap-3">
                <span className="text-2xl">{isUrgent ? '🚨' : '⚠️'}</span>
                <div className="text-center">
                    <p className={`font-bold text-sm uppercase tracking-wider ${isUrgent ? 'text-red-300' : 'text-amber-300'}`}>
                        Please stay inside camera frame
                    </p>
                    <p className="text-[11px] text-white/70 mt-0.5">
                        {isUrgent
                            ? `Interview auto-submits in ${remaining}s if you remain out of frame`
                            : 'Face not detected — reposition yourself in front of the camera'}
                    </p>
                </div>
            </div>
        </motion.div>
    );
};

// ─────────────────────────────────────────────────────────────
//  StagePrep — FIX #8: Timer now receives isRunning={true}
// ─────────────────────────────────────────────────────────────
const StagePrep = ({ currentQuestion, onSkip, duration, onTimeUp, currentIdx, totalQuestions }) => (
    <motion.div
        key="prep-stage"
        variants={ANIMS.perspective}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-3xl px-6"
    >
        <div className="max-w-3xl w-full text-center space-y-10">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <span className="text-gold-accent text-xs font-bold uppercase tracking-[0.3em] mb-4 block">
                    Preparation Phase · Question {currentIdx + 1}/{totalQuestions}
                </span>
                <h2 className="text-3xl md:text-4xl font-bold text-white leading-tight">
                    {currentQuestion?.text}
                </h2>
            </motion.div>

            <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', damping: 15, delay: 0.4 }}
                className="relative flex justify-center"
            >
                <div className="absolute inset-0 bg-gold-accent/5 rounded-full blur-3xl" />
                {/* FIX #8: isRunning passed correctly */}
                <Timer key={`prep-${currentIdx}`} duration={duration} onTimeUp={onTimeUp} isRunning={true} size={160} />
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="space-y-6">
                <p className="text-gray-400 text-sm italic max-w-lg mx-auto">
                    "Take a deep breath. Use this time to structure your thoughts. Recording begins automatically."
                </p>
                <button onClick={onSkip} className="gold-btn text-sm px-10 py-4">
                    Start Recording Now
                </button>
            </motion.div>
        </div>
    </motion.div>
);

// ─────────────────────────────────────────────────────────────
//  StageProcessing
// ─────────────────────────────────────────────────────────────
const StageProcessing = ({ progress }) => (
    <motion.div
        key="processing-stage"
        {...ANIMS.fadeIn}
        className="absolute inset-0 z-[60] flex flex-col items-center justify-center bg-black/95 backdrop-blur-md"
    >
        <div className="max-w-md w-full text-center space-y-8">
            <div className="relative w-24 h-24 mx-auto">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 border-4 border-gold-accent/10 border-t-gold-accent rounded-full"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 bg-gold-accent/20 rounded-full blur-xl animate-pulse" />
                </div>
            </div>

            <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white tracking-widest uppercase">Analyzing Performance</h2>
                <p className="text-gray-500 text-sm">Generating AI Behavioral Insights...</p>
            </div>

            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress.total > 0 ? (progress.done / progress.total) * 100 : 10}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="h-full bg-gold-accent"
                />
            </div>
            <p className="text-[10px] text-gray-600 uppercase tracking-widest font-bold">
                {progress.total > 0
                    ? `Evaluation ${progress.done} of ${progress.total} Completed`
                    : 'Preparing evaluation...'}
            </p>
        </div>
    </motion.div>
);

// ─────────────────────────────────────────────────────────────
//  WaveformBars — FIX #4: NO Math.random() in render path
//  Pre-computed heights, animated smoothly via CSS, updated on interval
// ─────────────────────────────────────────────────────────────
const BAR_COUNT = 24;

const WaveformBars = ({ isActive }) => {
    const [heights, setHeights] = useState(() =>
        Array.from({ length: BAR_COUNT }, () => 20)
    );

    useEffect(() => {
        if (!isActive) {
            setHeights(Array.from({ length: BAR_COUNT }, () => 20));
            return;
        }
        const id = setInterval(() => {
            setHeights(Array.from({ length: BAR_COUNT }, () =>
                15 + Math.floor(Math.random() * 65)
            ));
        }, 150);
        return () => clearInterval(id);
    }, [isActive]);

    return (
        <div className="bg-black/40 border border-white/5 rounded-2xl p-4 h-16 flex items-center justify-center gap-[3px] overflow-hidden">
            {heights.map((h, i) => (
                <div
                    key={i}
                    className="w-1.5 rounded-full bg-gold-accent/50"
                    style={{
                        height: `${h}%`,
                        transition: 'height 0.14s ease',
                        opacity: isActive ? 0.5 + (h / 100) * 0.5 : 0.2,
                    }}
                />
            ))}
        </div>
    );
};

// ─────────────────────────────────────────────────────────────
//  Audio blob decoder (for Whisper worker)
// ─────────────────────────────────────────────────────────────
const decodeAudioBlob = async (blob) => {
    const arrayBuffer = await blob.arrayBuffer();
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error('AudioContext not supported');
    const audioContext = new AudioContext({ sampleRate: 16000 });
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    return audioBuffer.getChannelData(0);
};

// ═════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═════════════════════════════════════════════════════════════
const InterviewRoom = () => {
    const location  = useLocation();
    const navigate  = useNavigate();
    const { user }  = useAuth();
    const config    = location.state;

    const webcamRef = useRef(null);
    const canvasRef = useRef(null);

    // ── Core interview state ──────────────────────────────────
    const [interview,        setInterview]        = useState(null);
    const [questions,        setQuestions]        = useState([]);
    const [currentIdx,       setCurrentIdx]       = useState(0);
    const [phase,            setPhase]            = useState(PHASE.LOADING);
    const [permissionGranted, setPermissionGranted] = useState(false);
    const [permissionError,  setPermissionError]  = useState('');
    const [stream,           setStream]           = useState(null);
    const [retryPayload,     setRetryPayload]     = useState(null);
    const [evalProgress,     setEvalProgress]     = useState({ done: 0, total: 0 });

    // ── Out-of-frame detection state ──────────────────────────
    const [showFrameWarning, setShowFrameWarning] = useState(false);
    const [frameMissingSec,  setFrameMissingSec]  = useState(0);
    const autoSubmitReasonRef = useRef('');  // stores reason string for results page

    // Double-submit guard
    const submittingRef  = useRef(false);
    // Phase ref — always in sync for use inside closures
    const phaseRef       = useRef(PHASE.LOADING);
    useEffect(() => { phaseRef.current = phase; }, [phase]);

    const isAnsweringPhase = phase === PHASE.ANSWERING;

    // ── Data collection ───────────────────────────────────────
    const [allRecordings,  setAllRecordings]  = useState([]);
    const [allFacialData,  setAllFacialData]  = useState([]);
    const [allPostureData, setAllPostureData] = useState([]);
    const [allVoiceData,   setAllVoiceData]   = useState([]);

    // Async eval pipeline storage
    const evalPromisesRef = useRef([]);

    // Whisper Web Worker
    const whisperWorkerRef = useRef(null);

     // ── AI hooks ──────────────────────────────────────────────
      const { startFaceAnalysis, stopFaceAnalysis, currentEmotion, facialScore, getFacialScore, getCurrentEmotion } = useFaceAnalysis(webcamRef, canvasRef);
      const { startPostureAnalysis, stopPostureAnalysis, postureLabel, postureScore, getPostureScore, getPostureLabel } = usePostureAnalysis(webcamRef);
       const { headTurned, turnDirection } = useEyeGaze(webcamRef, isAnsweringPhase);
      const {
         transcript: liveTranscript,
         finalTranscript,
         isListening,
         error: transcriptError,
         isFallbackMode,
         getFinalTranscript,
         resetTranscript,
         setManualTranscript
     } = useLiveTranscription(stream, isAnsweringPhase);
    const { startVoiceAnalysis,   stopVoiceAnalysis,   voiceMetrics }                  = useVoiceAnalysis(stream, liveTranscript);
    const { startRecording,       stopRecording,       recordedBlob }                  = useRecorder(stream);

    // Stable ref to handleSubmitAnswer so face-detection callback
    // can call it without a circular useCallback dependency
    const handleSubmitAnswerRef = useRef(null);

     const handleFaceWarning = useCallback(() => {
         setShowFrameWarning(true);
         toast.warn('⚠️ Please stay inside camera frame!', { toastId: 'face-warn', autoClose: 3000 });
     }, []);

     const handleFaceAutoSubmit = useCallback(() => {
         if (phaseRef.current !== PHASE.ANSWERING || submittingRef.current) return;
         autoSubmitReasonRef.current = 'auto_submit_out_of_frame';
         toast.error('🚨 Interview auto-submitted: candidate moved out of frame. All scores set to 0.', { autoClose: 6000 });
         // Use ref to avoid circular dependency with handleSubmitAnswer
         // Pass flag to indicate this is auto-submit due to face out of frame
         handleSubmitAnswerRef.current?.(true);
     }, []);

    const { isFaceVisible, secondsMissing } = useFaceDetection(
        webcamRef,
        isAnsweringPhase,
        handleFaceWarning,
        handleFaceAutoSubmit
    );

    // Sync warning banner state with face detection
    useEffect(() => {
        setShowFrameWarning(!isFaceVisible && isAnsweringPhase);
        setFrameMissingSec(secondsMissing);
    }, [isFaceVisible, secondsMissing, isAnsweringPhase]);
    // ═════════════════════════════════════════════════════════
    //  INITIALIZATION
    // ═════════════════════════════════════════════════════════

    useEffect(() => {
        if (!config) { navigate('/select-interview'); return; }

        // Init Whisper worker
        try {
            whisperWorkerRef.current = new Worker(
                new URL('../workers/whisperWorker.js', import.meta.url),
                { type: 'module' }
            );
        } catch (e) {
            console.warn('Whisper worker failed to init:', e.message);
        }

        initializeInterview();

        return () => {
            stopAllStreams();
            whisperWorkerRef.current?.terminate();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const initializeInterview = async () => {
        try {
            if (!navigator?.mediaDevices?.getUserMedia) {
                setPermissionError('Camera and microphone are not supported in this browser.');
                return;
            }
            
            logger.info('🔵 Requesting camera and microphone access...');
            
            // ── CRITICAL FIX: Request BOTH video and audio in a single call ──────────
            // This prevents Windows hardware lock and ensures MediaRecorder gets
            // a proper stream with both tracks. The Webcam component will reuse
            // this stream via videoConstraints.
            const mediaStream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    facingMode: 'user',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }, 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });
            
            logger.info('🟢 Media stream obtained successfully');
            
            const audioTracks = mediaStream.getAudioTracks();
            const videoTracks = mediaStream.getVideoTracks();
            
            logger.info('📊 Stream composition', {
                audioTracks: audioTracks.length,
                videoTracks: videoTracks.length,
                audioState: audioTracks[0]?.readyState,
                videoState: videoTracks[0]?.readyState,
                audioMuted: audioTracks[0]?.muted,
                videoMuted: videoTracks[0]?.muted
            });
            
            // Verify tracks are live
            if (audioTracks.length === 0) {
                throw new Error('🔴 No audio track in media stream');
            }
            
            if (videoTracks.length === 0) {
                throw new Error('🔴 No video track in media stream');
            }
            
            if (audioTracks[0].readyState !== 'live') {
                throw new Error(`🔴 Audio track not live. State: ${audioTracks[0].readyState}`);
            }
            
            if (videoTracks[0].readyState !== 'live') {
                throw new Error(`🔴 Video track not live. State: ${videoTracks[0].readyState}`);
            }
            
            logger.info('✅ All media tracks are live and ready');
            
            setStream(mediaStream);
            setPermissionGranted(true);

            const { data } = await API.post('/interview/create', {
                type:            config.type,
                difficultyLevel: config.difficulty,
                role:            config.role || 'General',
                questionCount:   config.questionCount || 7,
                customQuestions: config.customQuestions || []
            });

            setInterview(data);
            setQuestions(data.questions || []);
        } catch (error) {
            logger.error('🔴 Initialization error', { error: error.message, name: error.name });
            if (error.name === 'NotAllowedError') {
                setPermissionError('Camera and microphone access denied. Please allow access in your browser settings and reload.');
            } else if (error.name === 'NotFoundError') {
                setPermissionError('Camera or microphone not found. Please connect a camera and microphone and reload.');
            } else if (error.name === 'NotReadableError') {
                setPermissionError('Camera or microphone is already in use by another application. Please close other apps and reload.');
            } else if (error.name === 'OverconstrainedError') {
                setPermissionError('Your camera does not meet the required specifications. Try a different camera.');
            } else if (error.message) {
                setPermissionError(`Media error: ${error.message}`);
            } else {
                toast.error(error.response?.data?.message || 'Failed to start interview');
                navigate('/select-interview');
            }
        }
    };

    // ═════════════════════════════════════════════════════════
    //  PHASE STATE MACHINE
    // ═════════════════════════════════════════════════════════

    // Trigger preparation phase when questions load or when advancing to next question
    useEffect(() => {
        if (questions.length > 0 && permissionGranted && currentIdx < questions.length && phase === PHASE.LOADING) {
            const id = setTimeout(() => enterPreparationPhase(), 50);
            return () => clearTimeout(id);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [questions, permissionGranted, currentIdx, phase]);

    // ── PHASE 1: PREPARATION ─────────────────────────────────
    const enterPreparationPhase = useCallback(() => {
        phaseRef.current = PHASE.PREPARING;
        setPhase(PHASE.PREPARING);
        resetTranscript();
    }, []);

    // ═════════════════════════════════════════════════════════
    //  LIVE TRANSCRIPTION — Deepgram streaming
    //  • Resets transcript on each question
    //  • Streams audio to Deepgram WebSocket
    // ═════════════════════════════════════════════════════════
    const startTranscription = useCallback(() => {
        resetTranscript();
    }, [resetTranscript]);

    const stopTranscriptionSession = useCallback(() => {
        // useLiveTranscription handles auto-stop when isAnsweringPhase becomes false
        // No explicit stop needed
    }, []);

    // ── PHASE 2: ANSWERING ───────────────────────────────────
    // FIX #2: enterAnswerPhase defined BEFORE onPrepTimeUp so the callback
    // closure can reference it without a circular dependency.
    const enterAnswerPhase = useCallback(() => {
        // CRITICAL: Update phaseRef synchronously — setPhase() is batched async
        phaseRef.current = PHASE.ANSWERING;
        setPhase(PHASE.ANSWERING);
        
        logger.info('🟢 Entering ANSWERING phase', { 
            questionIdx: currentIdx, 
            totalQuestions: questions.length
        });

        startFaceAnalysis();
        startPostureAnalysis();
        if (stream) {
            startVoiceAnalysis();
            startRecording();
        }
        startTranscription();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stream, startFaceAnalysis, startPostureAnalysis, startVoiceAnalysis, startRecording, startTranscription]);

    // FIX #2: onPrepTimeUp now correctly references enterAnswerPhase
    const onPrepTimeUp = useCallback(() => {
        setPhase(PHASE.TRANSITION);
        setTimeout(() => enterAnswerPhase(), 800);
    }, [enterAnswerPhase]);

    // ── FINISH INTERVIEW ─────────────────────────────────────
    // FIX #3: Wrapped in useCallback so handleSubmitAnswer dependency is stable
      const finishInterview = useCallback(async (lastFacial, lastPosture, lastVoice, isOutOfFrame = false) => {
          setPhase(PHASE.PROCESSING);
          toast.info('Processing your interview… This may take a moment.');

          let facial, posture, voice, perQuestionData; // Declare at function scope

          try {
              // If out of frame, zero out ALL accumulated data
              if (isOutOfFrame) {
                  logger.warn('🚨 OUT OF FRAME: Zeroing out all accumulated data');
                  // Replace all accumulated data with zeros
                  facial = Array(allFacialData.length + 1).fill({ score: 0, emotion: 'Neutral' });
                  posture = Array(allPostureData.length + 1).fill({ score: 0, label: 'Out of Frame' });
                  voice = Array(allVoiceData.length + 1).fill({ score: 0, metrics: {} });
                  
                  // Create zero-score per-question data for each question
                  perQuestionData = (questions || []).map((q, idx) => ({
                      questionId: q._id,
                      transcription: 'Interview auto-submitted - candidate out of frame',
                      overallAnswerScore: 0,
                      detailedFeedback: 'This response was not evaluated due to candidate being out of camera frame.',
                      content_score: 0,
                      clarity_score: 0,
                      confidence_score: 0,
                      filler_words_score: 0
                  }));
              } else {
                  // Normal flow - accumulate data
                  facial  = [...allFacialData,  lastFacial];
                  posture = [...allPostureData, lastPosture];
                  voice   = [...allVoiceData,   lastVoice];
                  
                  setEvalProgress({ done: 0, total: evalPromisesRef.current.length });
                  const evalResults = await Promise.all(
                      evalPromisesRef.current.map(ep => ep.promise)
                  );
                  perQuestionData = evalResults;
              }

              const payload = {
                  interviewId:    interview._id,
                  perQuestionData: perQuestionData,
                  facialData:     facial,
                  postureData:    posture,
                  voiceData:      voice,
                  isOutOfFrame: isOutOfFrame  // Flag to indicate all-zero submission
              };
              
               console.log('[finishInterview] Payload being sent:', {
                   isOutOfFrame,
                   facialDataLength: facial.length,
                   facialDataSample: facial[0],
                   perQuestionDataLength: perQuestionData.length,
                   perQuestionDataSample: perQuestionData[0],
                   interviewId: interview._id
               });

               // CRITICAL: Sanitize payload to remove circular references before sending
               const sanitizedPayload = sanitizePayload(payload);
               const { data: result } = await API.post('/results', sanitizedPayload);
              stopAllStreams();
              toast.success('Interview processed successfully!');
              navigate(`/feedback?id=${result._id}`);
          } catch (error) {
              console.error('Processing error:', error);
              console.error('Error response:', error?.response?.data);
              console.error('Payload debug:', {
                  interviewId: interview?._id,
                  perQuestionDataLength: perQuestionData?.length,
                  facialDataLength: facial?.length,
                  postureDataLength: posture?.length,
                  voiceDataLength: voice?.length,
                  isOutOfFrame,
                  questionsCount: questions?.length
              });
              toast.error('Error processing interview. Please check your connection and try again.');
              setRetryPayload({
                  interviewId: interview._id,
                  facialData:  [...allFacialData,  lastFacial],
                  postureData: [...allPostureData, lastPosture],
                  voiceData:   [...allVoiceData,   lastVoice]
              });
              setPhase(PHASE.ERROR);
          }
      // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [interview, allFacialData, allPostureData, allVoiceData, questions, navigate]);

     // ── SUBMIT ANSWER ────────────────────────────────────────
     const handleSubmitAnswer = useCallback(async (isAutoSubmitOutOfFrame = false) => {
         if (phaseRef.current !== PHASE.ANSWERING || submittingRef.current) return;
         submittingRef.current = true;
         setPhase(PHASE.SUBMITTING);

         // CRITICAL: If auto-submit due to face out of frame, set all scores to 0
         let capturedFacialScore, capturedEmotion, capturedPostureScore, capturedPostureLabel;
         
         if (isAutoSubmitOutOfFrame) {
             logger.warn('🚨 AUTO-SUBMIT: Face out of frame detected. Setting all scores to 0.');
             capturedFacialScore = 0;
             capturedEmotion = 'Neutral';
             capturedPostureScore = 0;
             capturedPostureLabel = 'Out of Frame';
         } else {
             // CRITICAL: Capture scores BEFORE stopping analysis (use getter functions to avoid stale closures)
             capturedFacialScore = getFacialScore();
             capturedEmotion = getCurrentEmotion();
             capturedPostureScore = getPostureScore();
             capturedPostureLabel = getPostureLabel();
         }
         
         console.log('[handleSubmitAnswer] Captured scores before stopping:', {
             facial: capturedFacialScore,
             emotion: capturedEmotion,
             posture: capturedPostureScore,
             postureLabel: capturedPostureLabel,
             isAutoSubmitOutOfFrame
         });

         stopFaceAnalysis();
         stopPostureAnalysis();
         stopVoiceAnalysis();
         const blob = await stopRecording();
         stopTranscriptionSession();

         if (!questions || !questions[currentIdx]) {
             console.warn('handleSubmitAnswer: Question not found at index', currentIdx);
             setPhase(PHASE.ERROR);
             return;
         }

         const questionId       = questions[currentIdx]?._id;
         const currentTranscript = getFinalTranscript();

         console.log('[handleSubmitAnswer] Transcript captured:', {
             length: currentTranscript?.length || 0,
             preview: currentTranscript?.substring(0, 100) || '(empty)',
             isFallbackMode: isFallbackMode
         });

         // Use captured scores (from refs, not state) with safe fallbacks
         // For auto-submit out of frame, voice score is also 0
         const voiceScore = isAutoSubmitOutOfFrame ? 0 : voiceMetrics?.score || 70;
         const facialDataPoint  = { score: capturedFacialScore  || 0, emotion: capturedEmotion || 'Neutral' };
         const postureDataPoint = { score: capturedPostureScore || 0, label: capturedPostureLabel || 'Out of Frame' };
         const voiceDataPoint   = { score: voiceScore, metrics: { ...voiceMetrics } };

         console.log('[handleSubmitAnswer] Data points to save:', {
             facial: facialDataPoint,
             posture: postureDataPoint,
             voice: voiceDataPoint
         });

         setAllRecordings(prev  => [...prev,  { blob, questionId }]);
         setAllFacialData(prev  => [...prev,  facialDataPoint]);
         setAllPostureData(prev => [...prev, postureDataPoint]);
         setAllVoiceData(prev   => [...prev,  voiceDataPoint]);

         // Fire LLM eval in background
         // For auto-submit out of frame, skip LLM evaluation and use zero score
         let evalPromise;
         if (isAutoSubmitOutOfFrame) {
             evalPromise = Promise.resolve({
                 questionId,
                 transcription: 'Interview auto-submitted - candidate out of frame',
                 overallAnswerScore: 0,
                 detailedFeedback: 'This response was not evaluated due to candidate being out of camera frame.'
             });
         } else {
             evalPromise = evaluateQuestionAsync(blob, questionId, questions[currentIdx].text, currentTranscript);
         }
         evalPromisesRef.current.push({ questionId, promise: evalPromise });

         if (currentIdx < questions.length - 1) {
             // Advance to next question
             setPhase(PHASE.TRANSITION);
             setTimeout(() => {
                 setCurrentIdx(currentIdx + 1);
                 setPhase(PHASE.LOADING);
                 submittingRef.current = false;
             }, 700);
         } else {
             // Last question → finish
             setPhase(PHASE.TRANSITION);
             setTimeout(async () => {
                 await finishInterview(facialDataPoint, postureDataPoint, voiceDataPoint, isAutoSubmitOutOfFrame);
                 submittingRef.current = false;
             }, 800);
         }
     }, [
         currentIdx, questions, voiceMetrics, finishInterview,
         getFacialScore, getCurrentEmotion, getPostureScore, getPostureLabel,
         stopFaceAnalysis, stopPostureAnalysis, stopVoiceAnalysis, stopRecording
     ]);

     // Update ref so face-detection can call this without circular deps
     useEffect(() => { handleSubmitAnswerRef.current = handleSubmitAnswer; }, [handleSubmitAnswer]);

     // ── MONITOR TRANSCRIPT UPDATES ───────────────────────────────
     // FIX: Log transcript changes to help debug "Start speaking..." issue
     useEffect(() => {
         if (isAnsweringPhase && liveTranscript) {
             logger.info('🎤 Transcript updated', {
                 length: liveTranscript.length,
                 preview: liveTranscript.substring(0, 80) + (liveTranscript.length > 80 ? '...' : ''),
                 phase: phase
             });
         }
     }, [liveTranscript, isAnsweringPhase, phase]);

    // ── ASYNC LLM EVALUATION ─────────────────────────────────
    const evaluateQuestionAsync = async (blob, questionId, questionText, transcript) => {
        console.log('[evaluateQuestionAsync] Starting evaluation:', {
            questionId,
            questionTextPreview: questionText?.substring(0, 50),
            transcriptFromSpeech: transcript?.substring(0, 100) || '(empty)',
            hasBlob: !!blob,
            hasWhisperWorker: !!whisperWorkerRef.current
        });

        try {
            let transcription = transcript || 'Transcription unavailable.';
            const webSpeechLength = transcript?.length || 0;
            
            // Try Whisper transcription if we have audio
            if (blob && whisperWorkerRef.current) {
                console.log('[evaluateQuestionAsync] Attempting Whisper transcription...');
                console.log('[evaluateQuestionAsync] Web Speech transcript length:', webSpeechLength);
                
                try {
                    const pcmData = await decodeAudioBlob(blob);
                    const whisperResult = await new Promise((resolve) => {
                        const handleMsg = (e) => {
                            if (e.data.status === 'complete') {
                                whisperWorkerRef.current?.removeEventListener('message', handleMsg);
                                console.log('[evaluateQuestionAsync] Whisper raw result:', e.data.transcript?.substring(0, 100));
                                resolve(e.data.transcript);
                            } else if (e.data.status === 'error') {
                                whisperWorkerRef.current?.removeEventListener('message', handleMsg);
                                console.warn('[evaluateQuestionAsync] Whisper error');
                                resolve(null);
                            }
                        };
                        whisperWorkerRef.current.addEventListener('message', handleMsg);
                        whisperWorkerRef.current.postMessage({ action: 'transcribe', audioData: pcmData });
                    });
                    
                    // CRITICAL FIX: Only use Whisper if it provides quality output
                    // Compare Whisper vs Web Speech - use the better one
                    const whisperLength = whisperResult?.trim()?.length || 0;
                    console.log('[evaluateQuestionAsync] Whisper length:', whisperLength, '| Web Speech length:', webSpeechLength);
                    
                    if (whisperResult && whisperLength > 20 && whisperLength >= webSpeechLength * 0.5) {
                        // Whisper produced meaningful output - use it
                        transcription = whisperResult;
                        console.log('[evaluateQuestionAsync] ✅ Using WHISPER transcript (better quality)');
                    } else if (webSpeechLength > 20) {
                        // Web Speech has good content, Whisper was garbage - keep Web Speech
                        transcription = transcript;
                        console.log('[evaluateQuestionAsync] ⚠️ Whisper output poor, keeping WEB SPEECH transcript');
                    } else {
                        // Both are poor, use whatever we have
                        transcription = whisperResult || transcript || 'Transcription unavailable.';
                        console.log('[evaluateQuestionAsync] ⚠️ Both transcripts poor, using best available');
                    }
                } catch (err) {
                    console.warn('[evaluateQuestionAsync] Audio decode error:', err.message);
                    // Keep Web Speech transcript on error
                    transcription = transcript || 'Transcription unavailable.';
                }
            } else {
                console.log('[evaluateQuestionAsync] No Whisper available, using Web Speech transcript');
            }

            console.log('[evaluateQuestionAsync] Final transcription to send:', {
                length: transcription?.length,
                preview: transcription?.substring(0, 100)
            });

            let answerEval = { overallAnswerScore: 60, detailedFeedback: 'Evaluation pending.' };
            try {
                console.log('[evaluateQuestionAsync] Calling /interview/score-answer...');
                const { data: evalData } = await API.post('/interview/score-answer', {
                    transcription,
                    questionText,
                    questionId
                });
                console.log('[evaluateQuestionAsync] Gemini/LLM response:', {
                    score: evalData.overallAnswerScore,
                    source: evalData._source,
                    feedback: evalData.detailedFeedback?.substring(0, 100)
                });
                answerEval = evalData;
            } catch (err) {
                console.error('[evaluateQuestionAsync] LLM scoring error:', err);
            }

            setEvalProgress(prev => ({ ...prev, done: prev.done + 1 }));
            return { questionId, transcription, ...answerEval };
        } catch (error) {
            console.error('[evaluateQuestionAsync] Background eval error:', error);
            return {
                questionId,
                transcription:   'Evaluation failed.',
                overallAnswerScore: 50,
                detailedFeedback:  'Background evaluation encountered an error.'
            };
        }
    };



    // ═════════════════════════════════════════════════════════
    //  CLEANUP
    // ═════════════════════════════════════════════════════════
    const stopAllStreams = () => {
        stopFaceAnalysis();
        stopPostureAnalysis();
        stopVoiceAnalysis();
        stopTranscriptionSession();
        if (stream) {
            stream.getTracks().forEach(t => t.stop());
        }
    };

    // ── RETRY ────────────────────────────────────────────────
     const handleRetry = async () => {
         setPhase(PHASE.PROCESSING);
         try {
             const evalResults = await Promise.all(
                 evalPromisesRef.current.map(ep => ep.promise)
             );
             const payload = { ...retryPayload, perQuestionData: evalResults };
             // CRITICAL: Sanitize payload to remove circular references before sending
             const sanitizedPayload = sanitizePayload(payload);
             const { data: result } = await API.post('/results', sanitizedPayload);
            stopAllStreams();
            toast.success('Interview submitted successfully on retry!');
            navigate(`/feedback?id=${result._id}`);
        } catch (error) {
            toast.error('Retry failed. Please check your connection.');
            setPhase(PHASE.ERROR);
        }
    };

    // ═════════════════════════════════════════════════════════
    //  SCORE DISPLAY HELPERS
    // ═════════════════════════════════════════════════════════
    // Safe value getter — returns '--' only when still 0 (uninitialized), 
    // otherwise shows the actual number
    const safeScore = (v) => (v === 0 || v === null || v === undefined) ? '--' : Math.round(v);

    const overallConfidence = useMemo(() => {
        const f = facialScore  || 0;
        const p = postureScore || 0;
        const v = voiceMetrics?.score || 0;
        if (f === 0 && p === 0 && v === 0) return '--';
        const count = (f > 0 ? 1 : 0) + (p > 0 ? 1 : 0) + (v > 0 ? 1 : 0);
        return Math.round((f + p + v) / Math.max(count, 1));
    }, [facialScore, postureScore, voiceMetrics]);

    // ═════════════════════════════════════════════════════════
    //  RENDER GUARDS
    // ═════════════════════════════════════════════════════════

    if (permissionError) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4 bg-black">
                <motion.div {...ANIMS.zoomIn} className="glass-card p-12 max-w-md text-center border-red-500/20">
                    <div className="text-6xl mb-6">📷</div>
                    <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">Camera Access Required</h2>
                    <p className="text-gray-500 mb-8 leading-relaxed">{permissionError}</p>
                    <button onClick={() => window.location.reload()} className="gold-btn w-full">Enable & Retry</button>
                </motion.div>
            </div>
        );
    }

    if (phase === PHASE.ERROR && retryPayload) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4 bg-black">
                <motion.div {...ANIMS.perspective} className="glass-card p-12 text-center max-w-md border-red-500/30">
                    <h2 className="text-2xl font-bold text-red-500 mb-2">Submission Error</h2>
                    <p className="text-gray-400 mb-8">A temporary disruption occurred while saving your data. Your interview is cached locally.</p>
                    <button onClick={handleRetry} className="gold-btn w-full">Request Re-Submission</button>
                    <button onClick={() => window.location.reload()} className="mt-6 text-xs text-gray-600 hover:text-white transition-colors block mx-auto">
                        Discard & Restart
                    </button>
                </motion.div>
            </div>
        );
    }

    if (phase === PHASE.PROCESSING) {
        return (
            <div className="h-screen flex items-center justify-center bg-[#0B0B0F]">
                <StageProcessing progress={evalProgress} />
            </div>
        );
    }

    // ── Loading / waiting for questions ──────────────────────
    if (!questions.length) {
        return (
            <div className="h-screen flex flex-col items-center justify-center bg-[#0B0B0F] gap-10">
                <div className="relative w-24 h-24">
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                        className="absolute inset-0 border-b-2 border-gold-accent rounded-full"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-8 h-8 bg-gold-accent/10 rounded-full blur-xl animate-pulse" />
                    </div>
                </div>
                <div className="text-center space-y-2">
                    <h2 className="text-gold-accent text-[10px] font-bold uppercase tracking-[0.5em] animate-pulse">
                        Initializing Neural Core
                    </h2>
                    <p className="text-gray-600 text-[10px] uppercase tracking-widest font-medium">
                        Securing Interview Environment...
                    </p>
                </div>
            </div>
        );
    }

    const currentQuestion  = questions[currentIdx];
    const isPreparing      = phase === PHASE.PREPARING;
    const isAnswering      = phase === PHASE.ANSWERING;
    const isTransitioning  = phase === PHASE.TRANSITION;

    // ═════════════════════════════════════════════════════════
    //  MAIN RENDER
    // ═════════════════════════════════════════════════════════
    return (
        <div className="h-screen bg-[#0B0B0F] flex flex-col overflow-hidden text-white font-sans">
            <AnimatePresence mode="wait">
                {/* Preparation overlay */}
                {isPreparing && (
                    <StagePrep
                        key={`prep-${currentIdx}`}
                        currentQuestion={currentQuestion}
                        onSkip={onPrepTimeUp}
                        duration={PREP_DURATION}
                        onTimeUp={onPrepTimeUp}
                        currentIdx={currentIdx}
                        totalQuestions={questions.length}
                    />
                )}
            </AnimatePresence>

            {/* ── MAIN CONTENT ── */}
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">

                {/* LEFT / CENTER: Camera viewport */}
                <div className="flex-1 relative flex flex-col items-center justify-center overflow-hidden min-h-0">

                    {/* Cinematic vignette overlay */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/60 pointer-events-none z-10" />

                    <motion.div
                        initial={false}
                        animate={{
                            width:  isPreparing ? '100%' : isAnswering ? '96%' : '92%',
                            height: isPreparing ? '100%' : isAnswering ? '92%' : '88%',
                            filter: isTransitioning ? 'blur(8px)' : 'blur(0px)',
                            scale:  isTransitioning ? 1.05 : 1,
                        }}
                        transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
                        className="relative flex items-center justify-center rounded-3xl overflow-hidden border border-white/5 shadow-[0_0_80px_rgba(0,0,0,0.8)]"
                    >
                        {/* ── FIX: Use videoSource to pass our pre-obtained stream ───────── */}
                        {/* This prevents react-webcam from requesting a new stream, avoiding conflicts */}
                        <Webcam
                            ref={webcamRef}
                            audio={false}
                            videoSource={stream ? stream.getVideoTracks()[0]?.id : undefined}
                            mirrored={true}
                            screenshotFormat="image/jpeg"
                            videoConstraints={{ facingMode: 'user', width: 1280, height: 720 }}
                            className="w-full h-full object-cover"
                        />
                        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

                        {/* FIX #5: Clean CSS glow ring, no framer-motion infinite loops */}
                        <AnimatePresence>
                            {(isPreparing || isAnswering) && (
                                <motion.div
                                    key="overlay"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
                                >
                                    <FaceOverlay isAnswering={isAnswering} />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* ── Out-of-Frame Warning Banner ── */}
                        <AnimatePresence>
                            {showFrameWarning && isAnswering && (
                                <OutOfFrameWarning
                                    key="frame-warning"
                                    secondsMissing={frameMissingSec}
                                    autoSubmitAt={7}
                                />
                            )}
                        </AnimatePresence>

                        {/* Recording header — question #, REC dot, answer timer */}
                        <AnimatePresence>
                            {isAnswering && (
                                <motion.div
                                    key="rec-header"
                                    {...ANIMS.slideUp}
                                    className="absolute top-6 left-6 right-6 flex justify-between items-start z-20"
                                >
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <div className="recording-dot" />
                                            <span className="text-red-500 text-[10px] uppercase font-bold tracking-[0.2em]">
                                                Live Session
                                            </span>
                                        </div>
                                        <h3 className="text-lg font-bold tracking-tight text-white/90">
                                            Question {currentIdx + 1} of {questions.length}
                                        </h3>
                                    </div>
                                    {/* FIX #8: key prop forces remount between questions */}
                                    <Timer
                                        key={`ans-${currentIdx}`}
                                        duration={ANSWER_DURATION}
                                        onTimeUp={handleSubmitAnswer}
                                        isRunning={isAnswering}
                                        size={60}
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Submit / Next button */}
                        <AnimatePresence>
                            {isAnswering && (
                                <motion.div
                                    key="submit-btn"
                                    initial={{ y: 80, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    exit={{ y: 80, opacity: 0 }}
                                    transition={{ type: 'spring', damping: 20, stiffness: 200 }}
                                    className="absolute bottom-8 z-20"
                                >
                                    <button
                                        onClick={() => handleSubmitAnswer(false)}
                                        className="gold-btn px-10 py-4 text-base flex items-center gap-3"
                                    >
                                        {currentIdx < questions.length - 1
                                            ? 'End Answer & Next ⏭️'
                                            : 'Finalize Interview ✅'}
                                        <ArrowRightIcon className="w-4 h-4" />
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>

                         {/* ── Eye Contact Alert Popup ── */}
                         <AnimatePresence>
                             {isAnswering && headTurned && (
                                 <motion.div
                                     key="eye-contact-alert"
                                     initial={{ opacity: 0, scale: 0.8, y: -20 }}
                                     animate={{ opacity: 1, scale: 1, y: 0 }}
                                     exit={{ opacity: 0, scale: 0.8, y: -20 }}
                                     transition={{ duration: 0.3 }}
                                     className="absolute top-24 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
                                 >
                                     <div className="bg-gradient-to-r from-amber-900 to-orange-900 border-2 border-amber-400/60 rounded-2xl px-6 py-3 backdrop-blur-sm shadow-2xl">
                                         <div className="flex items-center gap-3">
                                             <span className="text-2xl animate-bounce">👀</span>
                                             <div>
                                                 <p className="text-amber-200 font-bold text-sm uppercase tracking-wider">Look at Camera</p>
                                                 <p className="text-amber-300/80 text-xs">Center your gaze on the lens</p>
                                             </div>
                                         </div>
                                     </div>
                                 </motion.div>
                             )}
                         </AnimatePresence>

                        {/* FIX #9: Question text — removed erroneous quotes around JSX expression */}
                        <AnimatePresence mode="wait">
                            {isAnswering && (
                                <motion.div
                                    key={currentIdx}
                                    initial={{ opacity: 0, y: 18 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -18 }}
                                    transition={{ duration: 0.4 }}
                                    className="absolute bottom-28 left-10 right-10 text-center pointer-events-none z-20"
                                >
                                    <p className="text-lg md:text-xl font-semibold text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] leading-snug">
                                        {currentQuestion?.text}
                                    </p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </div>

                {/* RIGHT: Analytics Dashboard */}
                <AnimatePresence>
                    {isAnswering && (
                        <motion.div
                            key="analytics"
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 28, stiffness: 140 }}
                            className="w-full lg:w-[380px] glass-card m-4 border-gold-accent/10 flex flex-col overflow-hidden z-30 min-h-0"
                        >
                            <div className="p-6 flex-1 overflow-y-auto space-y-6 custom-scrollbar">

                                {/* ── Voice Status Indicator ── */}
                                <div className={`px-4 py-3 rounded-lg flex items-center gap-3 transition-all ${
                                    voiceMetrics?.isMuted 
                                        ? 'bg-red-500/20 border border-red-500/40' 
                                        : voiceMetrics?.isSpeaking
                                        ? 'bg-green-500/20 border border-green-500/40'
                                        : 'bg-gray-500/20 border border-gray-500/40'
                                }`}>
                                    <span className="text-xl">
                                        {voiceMetrics?.isMuted ? '🔇' : voiceMetrics?.isSpeaking ? '🎤' : '⏸️'}
                                    </span>
                                    <div className="flex-1">
                                        <p className={`text-[9px] font-bold uppercase tracking-wider ${
                                            voiceMetrics?.isMuted ? 'text-red-300' : voiceMetrics?.isSpeaking ? 'text-green-300' : 'text-gray-300'
                                        }`}>
                                            {voiceMetrics?.isMuted ? 'Microphone Muted' : voiceMetrics?.isSpeaking ? 'Recording...' : 'Idle'}
                                        </p>
                                    </div>
                                </div>

                                {/* ── Biometric Scores ── */}
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between border-b border-white/5 pb-3">
                                        <h3 className="text-[10px] font-bold text-gold-accent uppercase tracking-[0.2em]">
                                            Biometric Feedback
                                        </h3>
                                        <div className="flex gap-1">
                                            <div className="w-1 h-1 rounded-full bg-gold-accent animate-pulse" />
                                            <div className="w-1 h-1 rounded-full bg-gold-accent animate-pulse [animation-delay:0.3s]" />
                                        </div>
                                    </div>

                                    {/* FIX #7: No initial/animate per card — use layout only to avoid re-animate on every score update */}
                                    <div className="grid grid-cols-2 gap-3">
                                        {[
                                            { label: 'Expression', value: safeScore(facialScore),    icon: '🎭', isGood: facialScore  > 70 },
                                            { label: 'Posture',    value: safeScore(postureScore),   icon: '🧍', isGood: postureScore > 70 },
                                            { label: 'Voice',      value: safeScore(voiceMetrics?.score), icon: '🎙️', isGood: (voiceMetrics?.score || 0) > 70 },
                                            { label: 'Confidence', value: overallConfidence,          icon: '💎', isGood: typeof overallConfidence === 'number' && overallConfidence > 70 },
                                        ].map((stat) => (
                                            <div
                                                key={stat.label}
                                                className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col items-center gap-1"
                                            >
                                                <span className="text-[9px] text-gray-500 uppercase font-bold tracking-tight">
                                                    {stat.label}
                                                </span>
                                                <div className="flex items-baseline gap-0.5">
                                                    <span className={`text-xl font-bold tabular-nums ${stat.isGood ? 'text-green-400' : 'text-gold-accent'}`}>
                                                        {stat.value}
                                                    </span>
                                                    {stat.value !== '--' && (
                                                        <span className="text-[9px] text-gray-600 font-bold">/100</span>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* ── Emotion label ── */}
                                {currentEmotion && (
                                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/5">
                                        <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Detected:</span>
                                        <span className="text-[11px] text-gold-accent font-semibold">{currentEmotion}</span>
                                    </div>
                                )}

                                {/* ── Voice waveform — FIX #4: No Math.random in render ── */}
                                <div className="space-y-2">
                                    <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">
                                        Voice Input Level
                                    </h3>
                                    <WaveformBars isActive={isAnswering} />
                                    {voiceMetrics?.wpm > 0 && (
                                        <div className="flex justify-between text-[10px] text-gray-600 px-1">
                                            <span>WPM: <span className="text-gray-400">{voiceMetrics.wpm}</span></span>
                                            <span>Fillers: <span className="text-gray-400">{voiceMetrics.fillerCount}</span></span>
                                            <span>Pauses: <span className="text-gray-400">{voiceMetrics.pauseCount}</span></span>
                                        </div>
                                    )}
                                </div>

                                {/* ── Mute Status Indicator ── */}
                                {voiceMetrics?.isMuted && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-900/30 border border-red-500/40"
                                    >
                                        <span className="text-lg">🔇</span>
                                        <div className="flex-1">
                                            <p className="text-[10px] text-red-300 font-bold uppercase tracking-wider">Microphone Muted</p>
                                            <p className="text-[9px] text-red-400/80 mt-0.5">
                                                Duration: {voiceMetrics.muteDuration?.toFixed(1)}s
                                            </p>
                                        </div>
                                    </motion.div>
                                )}

                                {/* ── Live Transcript ── */}
                                <div className="flex flex-col space-y-2" style={{ minHeight: '160px' }}>
                                    <div className="flex justify-between items-center">
                                        <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">
                                            {isFallbackMode ? '📝 Manual Transcript' : 'Live Transcript'}
                                        </h3>
                                        <span className="text-[9px] text-gold-accent/70 font-semibold">
                                            {isFallbackMode ? '⌨️ Type below' : (isListening ? '🎙️ Listening...' : '⏸️ Ready')}
                                        </span>
                                    </div>
                                    {isFallbackMode ? (
                                        <textarea
                                            className="flex-1 bg-black/60 border border-gold-accent/30 rounded-xl p-4 text-gray-300 text-sm focus:outline-none focus:border-gold-accent resize-none"
                                            placeholder="Type or paste your response here..."
                                            value={liveTranscript}
                                            onChange={(e) => setManualTranscript(e.target.value)}
                                            style={{ minHeight: '140px' }}
                                        />
                                    ) : (
                                        <div className="flex-1 bg-black/60 border border-gold-accent/10 rounded-xl p-4 overflow-y-auto custom-scrollbar" style={{ minHeight: '140px' }}>
                                            <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap font-medium">
                                                {liveTranscript ? (
                                                    <>
                                                        {liveTranscript}
                                                        {isListening && (
                                                            <motion.span
                                                                animate={{ opacity: [1, 0, 1] }}
                                                                transition={{ repeat: Infinity, duration: 0.8 }}
                                                                className="inline-block w-1.5 h-4 ml-1 bg-gold-accent translate-y-0.5"
                                                            />
                                                        )}
                                                    </>
                                                ) : isListening ? (
                                                    <span className="text-gray-600 text-xs uppercase tracking-widest font-semibold animate-pulse">
                                                        Listening...
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-600 text-xs uppercase tracking-widest font-semibold">
                                                        Start speaking...
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                    )}
                                </div>

                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default InterviewRoom;
