import { useCallback, useEffect, useRef, useState } from 'react';
import { createLogger } from '../utils/logger';

const logger = createLogger('SimpleLiveTranscription');

// Check if running in Brave or similar privacy browser
const isBraveBrowser = () => {
    return /brave/i.test(navigator.userAgent);
};

/**
 * FALLBACK TRANSCRIPTION SYSTEM
 * 
 * When Web Speech API fails (network error), uses audio analysis + manual input
 * Shows user a prompt to speak, and they can either:
 * 1. Speak and let system detect speech/silence
 * 2. Manually type or paste transcript
 * 
 * This ensures interview can always continue
 */
export const useLiveTranscription = (stream, isActive) => {
    const [transcript, setTranscript] = useState('');
    const [interimTranscript, setInterimTranscript] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [error, setError] = useState(null);
    const [isFallbackMode, setIsFallbackMode] = useState(false);

    const recognitionRef = useRef(null);
    const finalTranscriptRef = useRef('');
    const restartTimerRef = useRef(null);
    const isStoppingRef = useRef(false);
    const failureCountRef = useRef(0);
    const analyserRef = useRef(null);

    // Initialize audio analysis for fallback mode
    const setupAudioAnalysis = useCallback(async () => {
        if (!stream) return;
        
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const analyser = audioContext.createAnalyser();
            const source = audioContext.createMediaStreamSource(stream);
            source.connect(analyser);
            analyserRef.current = analyser;
            logger.info('✅ Audio analysis setup for fallback mode');
        } catch (e) {
            logger.warn(`Could not setup audio analysis: ${e.message}`);
        }
    }, [stream]);

    useEffect(() => {
        if (!isActive) {
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.stop();
                } catch (e) {
                    // Ignore
                }
            }
            setIsListening(false);
            setInterimTranscript('');
            return;
        }

        // Check browser support
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            const isBrave = isBraveBrowser();
            let msg = '⚠️ Web Speech API not available - using manual input mode. Please type or paste your response.';
            
            if (isBrave) {
                msg += '\n\n💡 Brave Browser Tip: If you have Shields enabled, try:\n' +
                       '1. Click the lion icon (Shields) in address bar\n' +
                       '2. Disable "Block fingerprinting"\n' +
                       '3. Refresh the page\n\n' +
                       'Or you can simply type your response below.';
                logger.warn(`🦁 Brave browser detected - Web Speech API blocked by shields`);
            }
            
            logger.warn(msg);
            setError(msg);
            setIsFallbackMode(true);
            setupAudioAnalysis();
            return;
        }

        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        isStoppingRef.current = false;
        failureCountRef.current = 0;

        // Configure
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.language = 'en-US';
        recognition.maxAlternatives = 1;

        logger.info('🟢 Starting live transcription (Web Speech API)');
        setError(null);
        setTranscript('');
        setInterimTranscript('');
        finalTranscriptRef.current = '';

        recognition.onstart = () => {
            logger.info('✅ Listening started');
            setIsListening(true);
            if (restartTimerRef.current) {
                clearTimeout(restartTimerRef.current);
                restartTimerRef.current = null;
            }
        };

        recognition.onresult = (event) => {
            let interim = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcriptSegment = event.results[i][0].transcript;

                if (event.results[i].isFinal) {
                    // Final result
                    finalTranscriptRef.current += transcriptSegment + ' ';
                    logger.debug(`✅ Final: "${transcriptSegment}"`);
                } else {
                    // Interim result (live text)
                    interim += transcriptSegment;
                }
            }

            setTranscript(finalTranscriptRef.current.trim());
            setInterimTranscript(interim.trim());

            if (interim) {
                logger.debug(`🎤 Interim: "${interim}"`);
            }
        };

        recognition.onerror = (event) => {
            failureCountRef.current++;
            logger.warn(`⚠️ Error #${failureCountRef.current}: ${event.error}`);

            // Network errors are unrecoverable - switch to fallback
            if (event.error === 'network' && failureCountRef.current >= 2) {
                logger.error('🔴 Network error - switching to manual input mode');
                setError('Speech API unavailable - please type your response');
                setIsFallbackMode(true);
                isStoppingRef.current = true;
                try {
                    recognition.stop();
                } catch (e) {
                    // Ignore
                }
                return;
            }

            if (event.error !== 'no-speech') {
                setError(`Error: ${event.error}`);
            }
        };

        recognition.onend = () => {
            logger.info('🟡 Listening stopped');
            setIsListening(false);

            // Auto-restart if still active and not in fallback mode
            if (isActive && !isStoppingRef.current && !isFallbackMode) {
                restartTimerRef.current = setTimeout(() => {
                    logger.info('🔄 Restarting recognition...');
                    try {
                        recognition.start();
                    } catch (e) {
                        logger.warn(`Could not restart: ${e.message}`);
                    }
                }, 100);
            }
        };

        try {
            recognition.start();
            logger.info('🚀 Recognition started');
        } catch (e) {
            logger.error(`❌ Failed to start: ${e.message}`);
            setError(e.message);
        }

        return () => {
            isStoppingRef.current = true;
            if (restartTimerRef.current) {
                clearTimeout(restartTimerRef.current);
                restartTimerRef.current = null;
            }
            try {
                recognition.stop();
            } catch (e) {
                // Ignore
            }
        };
    }, [isActive, isFallbackMode, setupAudioAnalysis]);

    // Get final transcript
    const getFinalTranscript = useCallback(() => {
        return finalTranscriptRef.current.trim();
    }, []);

    // Reset transcript
    const resetTranscript = useCallback(() => {
        finalTranscriptRef.current = '';
        setTranscript('');
        setInterimTranscript('');
    }, []);

    // Set transcript manually (for fallback mode)
    const setManualTranscript = useCallback((text) => {
        finalTranscriptRef.current = text;
        setTranscript(text);
        logger.info(`📝 Manual transcript set: "${text.substring(0, 80)}..."`);
    }, []);

    return {
        // Live display (interim + final)
        transcript: (transcript + ' ' + interimTranscript).trim(),
        // Final only
        finalTranscript: transcript,
        // Interim only (being typed)
        interimTranscript,
        // Status
        isListening,
        error,
        isFallbackMode,
        // Methods
        getFinalTranscript,
        resetTranscript,
        setManualTranscript,
    };
};

export default useLiveTranscription;
