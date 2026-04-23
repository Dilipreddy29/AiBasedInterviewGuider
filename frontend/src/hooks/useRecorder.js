import { useState, useRef, useCallback } from 'react';
import { createLogger } from '../utils/logger';

const logger = createLogger('Recorder');

/**
 * Custom hook for MediaRecorder-based audio/video recording.
 * Records WebM blobs from a MediaStream.
 * 
 * @param {MediaStream} stream - Active audio/video MediaStream
 * @returns {{ startRecording, stopRecording, recordedBlob }}
 */
export const useRecorder = (stream) => {
    const [recordedBlob, setRecordedBlob] = useState(null);
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);

    const startRecording = useCallback(() => {
        if (!stream) {
            logger.warn('🔴 No stream provided to startRecording');
            return;
        }

        // ── FIX: Validate stream has active tracks ──────────────────────────
        const audioTracks = stream.getAudioTracks();
        const videoTracks = stream.getVideoTracks();
        
        logger.info('📊 Stream tracks validation', {
            audioTracks: audioTracks.length,
            videoTracks: videoTracks.length,
            audioState: audioTracks[0]?.readyState,
            videoState: videoTracks[0]?.readyState,
            audioMuted: audioTracks[0]?.muted
        });

        if (audioTracks.length === 0) {
            logger.error('🔴 CRITICAL: No audio tracks in stream! Recording will be empty!');
            return;
        }

        if (audioTracks[0].readyState !== 'live') {
            logger.error('🔴 CRITICAL: Audio track is not live!', { state: audioTracks[0].readyState });
            return;
        }

        chunksRef.current = [];
        setRecordedBlob(null);

        try {
            // ── FIX: Smart MIME type selection based on available tracks ──────
            let mimeType;
            const hasVideo = videoTracks.length > 0 && videoTracks[0].readyState === 'live';
            
            if (hasVideo) {
                // Prefer video/webm with audio
                if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
                    mimeType = 'video/webm;codecs=vp9,opus';
                } else if (MediaRecorder.isTypeSupported('video/webm')) {
                    mimeType = 'video/webm';
                } else {
                    mimeType = 'video/mp4';
                }
            } else {
                // Audio-only stream — use audio MIME types
                if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
                    mimeType = 'audio/webm;codecs=opus';
                } else if (MediaRecorder.isTypeSupported('audio/webm')) {
                    mimeType = 'audio/webm';
                } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
                    mimeType = 'audio/ogg;codecs=opus';
                } else {
                    mimeType = 'audio/mp4';
                }
            }

            logger.info('🟢 Using MIME type', { mimeType });

            const mediaRecorder = new MediaRecorder(stream, { mimeType });

            mediaRecorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    chunksRef.current.push(event.data);
                    logger.debug(`📤 Chunk captured: ${event.data.size} bytes (total: ${chunksRef.current.length} chunks)`);
                } else {
                    logger.warn('⚠️ Received empty data chunk');
                }
            };

            mediaRecorder.onerror = (event) => {
                logger.error('🔴 MediaRecorder error', { error: event.error });
            };

            mediaRecorder.onstart = () => {
                logger.info('🟢 Recording started successfully');
            };

            mediaRecorder.onstop = () => {
                const totalBytes = chunksRef.current.reduce((sum, chunk) => sum + chunk.size, 0);
                logger.info('🟡 Recording stopped', { totalBytes, chunks: chunksRef.current.length });
            };

            mediaRecorder.start(1000); // Collect data every 1 second
            mediaRecorderRef.current = mediaRecorder;
            
            logger.info('✅ MediaRecorder started', { state: mediaRecorder.state });
        } catch (error) {
            logger.error('🔴 CRITICAL: Failed to start MediaRecorder', {
                error: error.message,
                name: error.name,
                audioTracks: audioTracks.length,
                videoTracks: videoTracks.length
            });
        }
    }, [stream]);

    const stopRecording = useCallback(() => {
        return new Promise((resolve) => {
            logger.info('🟡 stopRecording called');
            
            if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
                logger.warn('⚠️ MediaRecorder is already inactive or not initialized');
                const totalBytes = chunksRef.current.reduce((sum, chunk) => sum + chunk.size, 0);
                logger.info('📦 Creating blob from chunks', { chunks: chunksRef.current.length, totalBytes });
                
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                setRecordedBlob(blob);
                
                if (blob.size === 0) {
                    logger.error('🔴 CRITICAL: Blob size is 0 bytes!', {
                        reason: 'No audio was recorded. Check: 1) Permission, 2) Mic track status, 3) MediaRecorder init'
                    });
                } else {
                    logger.info(`✅ Blob created: ${blob.size} bytes`);
                }
                
                resolve(blob);
                return;
            }

            const currentState = mediaRecorderRef.current.state;
            logger.info('📊 Current MediaRecorder state', { state: currentState });

            mediaRecorderRef.current.onstop = () => {
                const totalBytes = chunksRef.current.reduce((sum, chunk) => sum + chunk.size, 0);
                logger.info('📦 Creating blob from chunks', { chunks: chunksRef.current.length, totalBytes });
                
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                setRecordedBlob(blob);
                
                if (blob.size === 0) {
                    logger.error('🔴 CRITICAL: Blob size is 0 bytes!', {
                        possibleCauses: ['Mic permission denied', 'Audio track muted/ended', 'MediaRecorder failed to start']
                    });
                } else {
                    logger.info(`✅ Blob created: ${blob.size} bytes`);
                }
                
                resolve(blob);
            };

            try {
                mediaRecorderRef.current.stop();
                logger.info('🟡 MediaRecorder.stop() called');
            } catch (error) {
                logger.error('🔴 Error stopping MediaRecorder', { error: error.message });
                // Fallback: resolve with empty blob
                const blob = new Blob([], { type: 'audio/webm' });
                resolve(blob);
            }
        });
    }, []);

    return { startRecording, stopRecording, recordedBlob };
};
