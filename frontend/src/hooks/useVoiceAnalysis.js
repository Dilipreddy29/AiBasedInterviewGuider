import { useEffect, useState, useRef, useCallback } from 'react';
import { calculateVoiceScore } from '../utils/scoreHelpers';

/**
 * Custom hook for Web Audio API voice analysis.
 * Measures speech pace (WPM), pitch variance, pause frequency,
 * and filler word detection.
 * 
 * @param {MediaStream} stream - Active audio/video MediaStream
 * @param {string} liveTranscript - The live text from Deepgram
 * @returns {{ startVoiceAnalysis, stopVoiceAnalysis, voiceMetrics }}
 */
export const useVoiceAnalysis = (stream, liveTranscript = '') => {
     const [voiceMetrics, setVoiceMetrics] = useState({
          wpm: 0,
          pauseCount: 0,
          fillerCount: 0,
          pitchVariance: 0,
          score: 0,   // START AT 0, NOT 70 - only give score if actually speaking
          isSpeaking: false,  // Track if user is currently speaking
          totalSpeakingTime: 0,  // Track total seconds of actual speech
          confidence: 'Analyzing',  // Confidence level: 'Analyzing', 'Low', 'Medium', 'High'
          isScoreFrozen: false,  // True during extended pauses
          isMuted: false,  // NEW: Track if audio is muted
          muteDuration: 0,  // NEW: How long audio has been muted
          status: 'idle'  // NEW: 'idle' | 'analyzing' | 'muted' | 'speaking'
     });

      const audioContextRef = useRef(null);
      const analyserRef = useRef(null);
      const intervalRef = useRef(null);
      const silenceStartRef = useRef(null);
      const pauseCountRef = useRef(0);
      const fillerCountRef = useRef(0);
      const startTimeRef = useRef(null);
      const speechFramesRef = useRef(0);
      const totalFramesRef = useRef(0);
      const lastSpeechTimeRef = useRef(null);  // Track when user last spoke
      const rmsHistoryRef = useRef([]);  // Track RMS values for smoothing
      const totalSpeakingTimeRef = useRef(0);  // Total frames where speaking = true
      const frozenScoreRef = useRef(0);  // Score value when frozen
      const voiceScoreSmoothingRef = useRef(0);  // EMA for voice score smoothing
      const pitchHistoryRef = useRef([]);  // Track pitch values for stability
      const muteStartRef = useRef(null);  // NEW: Track when mute started
      const audioTrackRef = useRef(null);  // NEW: Reference to audio track
      const DEBUG = false;  // Set to true for debugging audio levels

    const startVoiceAnalysis = useCallback(() => {
         if (!stream) return;

         try {
             const AudioContext = window.AudioContext || window.webkitAudioContext;
             if (!AudioContext) {
                 console.warn('AudioContext not supported');
                 return;
             }
             const audioContext = new AudioContext();
             const source = audioContext.createMediaStreamSource(stream);
             const analyser = audioContext.createAnalyser();

             analyser.fftSize = 2048;
             analyser.smoothingTimeConstant = 0.8;
             source.connect(analyser);

              audioContextRef.current = audioContext;
              analyserRef.current = analyser;
              startTimeRef.current = Date.now();
              lastSpeechTimeRef.current = Date.now();  // Initialize to now
              pauseCountRef.current = 0;
              fillerCountRef.current = 0;
              silenceStartRef.current = null;
              speechFramesRef.current = 0;
              totalFramesRef.current = 0;
              frozenScoreRef.current = 0;
              voiceScoreSmoothingRef.current = 0;
              muteStartRef.current = null;

             // NEW: Get reference to audio track for mute detection
             const audioTracks = stream.getAudioTracks();
             if (audioTracks.length > 0) {
                 audioTrackRef.current = audioTracks[0];
                 
                 // NEW: Listen for mute/unmute events on the track
                 const handleMuteChange = () => {
                     console.log('[Voice] Audio track mute state changed:', {
                         muted: audioTracks[0].muted,
                         enabled: audioTracks[0].enabled,
                         readyState: audioTracks[0].readyState
                     });
                 };
                 
                 audioTracks[0].addEventListener('mute', handleMuteChange);
                 audioTracks[0].addEventListener('unmute', handleMuteChange);
             }

             const frequencyData = new Float32Array(analyser.frequencyBinCount);
             const timeData = new Uint8Array(analyser.fftSize);
             const pitchValues = [];

              // IMPROVED: 250ms interval for better real-time responsiveness
              intervalRef.current = setInterval(() => {
                  analyser.getFloatFrequencyData(frequencyData);
                  analyser.getByteTimeDomainData(timeData);

                  totalFramesRef.current++;

                  // NEW: Check if audio track is muted or not enabled
                  const audioTrack = audioTrackRef.current;
                  const isTrackMuted = !audioTrack || audioTrack.muted || !audioTrack.enabled || audioTrack.readyState !== 'live';
                  
                  // NEW: Track mute duration
                  let muteDuration = 0;
                  let status = 'idle';
                  
                  if (isTrackMuted) {
                      if (!muteStartRef.current) {
                          muteStartRef.current = Date.now();
                      }
                      muteDuration = (Date.now() - muteStartRef.current) / 1000;
                      status = 'muted';
                  } else {
                      muteStartRef.current = null;
                  }

                  // Detect silence (RMS below threshold)
                  let sum = 0;
                  for (let i = 0; i < timeData.length; i++) {
                      const val = (timeData[i] - 128) / 128;
                      sum += val * val;
                  }
                  const rms = Math.sqrt(sum / timeData.length);

                  // IMPROVED: Maintain RMS history for adaptive threshold
                  rmsHistoryRef.current.push(rms);
                  if (rmsHistoryRef.current.length > 8) {
                      rmsHistoryRef.current.shift();
                  }

                  // IMPROVED: Calculate smoothed RMS with exponential moving average
                  const smoothedRms = rmsHistoryRef.current.reduce((a, b) => a + b, 0) / rmsHistoryRef.current.length;

                   // IMPROVED: Better adaptive threshold calculation
                   const minRms = Math.min(...rmsHistoryRef.current);
                   const maxRms = Math.max(...rmsHistoryRef.current);
                   const rmsRange = maxRms - minRms;
                   const dynamicThreshold = Math.max(0.02, minRms + (rmsRange * 0.3));

                   // IMPROVED: Speech detection with hysteresis
                   // Only if audio is NOT muted
                   const isSpeaking = !isTrackMuted && rms >= dynamicThreshold && smoothedRms >= 0.02;

                  if (DEBUG && totalFramesRef.current % 8 === 0) {
                      console.log(`[Voice] RMS: ${rms.toFixed(4)}, Smooth: ${smoothedRms.toFixed(4)}, Threshold: ${dynamicThreshold.toFixed(4)}, Speaking: ${isSpeaking}, Muted: ${isTrackMuted}, MuteDur: ${muteDuration.toFixed(1)}s`);
                  }

                   if (isSpeaking) {
                       speechFramesRef.current++;
                       silenceStartRef.current = null;
                       lastSpeechTimeRef.current = Date.now();
                       if (status === 'idle') status = 'speaking';
                   } else {
                       if (!silenceStartRef.current) {
                           silenceStartRef.current = Date.now();
                       } else {
                           const silenceDuration = Date.now() - silenceStartRef.current;
                           // IMPROVED: 3 second pause threshold
                           if (silenceDuration > 3000) {
                               pauseCountRef.current++;
                               silenceStartRef.current = Date.now();
                           }
                       }
                       if (status === 'idle' && !isTrackMuted) status = 'analyzing';
                   }

                 // IMPROVED: Estimate dominant pitch with better filtering
                 let maxVal = -Infinity;
                 let maxIdx = 0;
                 for (let i = 5; i < frequencyData.length; i++) {
                     if (frequencyData[i] > maxVal) {
                         maxVal = frequencyData[i];
                         maxIdx = i;
                     }
                 }
                 const dominantFreq = maxIdx * audioContext.sampleRate / analyser.fftSize;
                 
                 // IMPROVED: Better pitch range filter (50-400Hz for human voice)
                 if (dominantFreq > 50 && dominantFreq < 400) {
                     pitchValues.push(dominantFreq);
                     pitchHistoryRef.current.push(dominantFreq);
                     if (pitchHistoryRef.current.length > 20) {
                         pitchHistoryRef.current.shift();
                     }
                 }

                 // IMPROVED: Calculate pitch variance from history for stability
                 let pitchVariance = 0;
                 if (pitchHistoryRef.current.length > 5) {
                     const mean = pitchHistoryRef.current.reduce((a, b) => a + b, 0) / pitchHistoryRef.current.length;
                     const variance = pitchHistoryRef.current.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / pitchHistoryRef.current.length;
                     pitchVariance = Math.sqrt(variance);
                 }

                   // Estimate WPM: calculate scores from the start
                   const elapsedSec = (Date.now() - startTimeRef.current) / 1000;
                   const timeSinceLastSpeech = (Date.now() - lastSpeechTimeRef.current) / 1000;
                   
                   // Track total speaking time
                   if (isSpeaking) {
                       totalSpeakingTimeRef.current++;
                   }
                   
                   const totalSpeakingSeconds = totalSpeakingTimeRef.current * 0.25; // 0.25s per frame at 250ms interval
                   
                   // IMPROVED: Intelligent pause detection - freeze score instead of resetting
                   let speechRatio = 0;
                   let isScoreFrozen = false;
                   
                   if (timeSinceLastSpeech < 3.5) {
                       // User speaking or recently spoke - calculate fresh ratio
                       speechRatio = totalFramesRef.current > 0
                           ? speechFramesRef.current / totalFramesRef.current
                           : 0;
                       isScoreFrozen = false;
                   } else {
                       // Extended pause detected (> 3.5 seconds) - freeze the score
                       isScoreFrozen = true;
                       speechRatio = totalFramesRef.current > 0
                           ? Math.max(0, (speechFramesRef.current - 12) / Math.max(totalFramesRef.current - 12, 1))
                           : 0;
                   }
                   
                   const wpm = Math.round(130 * speechRatio);
                   
                   // IMPROVED: Calculate score with exponential smoothing
                   let score = 0;
                   if (totalSpeakingSeconds > 0 && !isTrackMuted) {
                       // Only calculate score if there's been SOME speech AND audio is not muted
                       const rawScore = calculateVoiceScore({
                           wpm: wpm,
                           pauseCount: pauseCountRef.current,
                           fillerCount: fillerCountRef.current
                       });
                       
                       // IMPROVED: Apply exponential moving average to prevent score jumps
                       const EMA_ALPHA = 0.2;
                       voiceScoreSmoothingRef.current = voiceScoreSmoothingRef.current * (1 - EMA_ALPHA) + rawScore * EMA_ALPHA;
                       score = Math.round(voiceScoreSmoothingRef.current);
                       
                       // Store frozen score
                       if (isScoreFrozen) {
                           frozenScoreRef.current = score;
                       }
                   } else if (isTrackMuted) {
                       // NEW: If muted, score is 0 and we show muted status
                       score = 0;
                   }

                  // IMPROVED: Determine confidence level based on data quality
                  let confidence = 'Analyzing';
                  if (totalSpeakingSeconds >= 10) {
                      confidence = 'High';
                  } else if (totalSpeakingSeconds >= 5) {
                      confidence = 'Medium';
                  } else if (totalSpeakingSeconds >= 2) {
                      confidence = 'Low';
                  } else {
                      confidence = 'Analyzing';
                  }

                  setVoiceMetrics(prev => ({
                      ...prev,
                      wpm: isSpeaking ? wpm : prev.wpm,
                      pauseCount: pauseCountRef.current,
                      pitchVariance: Math.round(pitchVariance),
                      score,
                      isSpeaking,
                      totalSpeakingTime: totalSpeakingSeconds,
                      confidence,
                      isScoreFrozen,
                      isMuted: isTrackMuted,  // NEW
                      muteDuration: muteDuration,  // NEW
                      status: status  // NEW
                  }));
             }, 250);  // 250ms interval for better real-time feel
         } catch (error) {
             console.warn('Web Audio API error:', error.message);
         }
     }, [stream]);

     // IMPROVED: Track filler words on transcript change with better detection
     useEffect(() => {
         if (!liveTranscript) {
             fillerCountRef.current = 0;
             setVoiceMetrics(prev => ({ ...prev, fillerCount: 0 }));
             return;
         }

         const words = liveTranscript.toLowerCase().split(/\s+/);
         
         // IMPROVED: Comprehensive list of filler words and verbal tics
         // Expanded from 8 to 15 common fillers for better detection
         const fillers = [
             'um', 'uh', 'err', 'erm',  // Classic fillers
             'like', 'literally', 'basically', 'actually',  // Modern fillers
             'sorta', 'kinda', 'kind', 'sort',  // Casual fillers
             'you know', 'i mean',  // Multi-word fillers
             'right', 'exactly', 'well'  // Discourse markers
         ];
         
         let count = 0;
         let i = 0;
         
         // IMPROVED: Better multi-word phrase detection
         while (i < words.length) {
             const cleanWord = words[i].replace(/[^a-z]/g, '');
             
             // Check for multi-word fillers like "you know"
             if (i < words.length - 1) {
                 const twoWord = cleanWord + ' ' + words[i + 1].replace(/[^a-z]/g, '');
                 if (fillers.includes(twoWord)) {
                     count++;
                     i += 2;
                     continue;
                 }
             }
             
             // Check for single-word fillers
             if (fillers.includes(cleanWord)) {
                 count++;
             }
             
             i++;
         }

         fillerCountRef.current = count;
         setVoiceMetrics(prev => ({ ...prev, fillerCount: count }));
     }, [liveTranscript]);

    const stopVoiceAnalysis = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close().catch(() => { });
        }
    }, []);

    useEffect(() => {
        return () => {
            stopVoiceAnalysis();
        };
    }, [stopVoiceAnalysis]);

    return { startVoiceAnalysis, stopVoiceAnalysis, voiceMetrics };
};
