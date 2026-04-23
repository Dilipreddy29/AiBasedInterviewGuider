/**
 * Google Cloud Speech-to-Text WebSocket Handler
 * Real-time transcription via WebSocket for streaming audio
 * 
 * Installation:
 * npm install @google-cloud/speech express-ws google-auth-library
 */

const speech = require('@google-cloud/speech').v1p1beta1;
const { GoogleAuth } = require('google-auth-library');
const path = require('path');

const logger = require('../utils/logger'); // Adjust path as needed

// Initialize Google Speech client
let speechClient = null;

/**
 * Initialize Google Speech API client with credentials
 */
async function initializeSpeechClient() {
    try {
        if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
            speechClient = new speech.SpeechClient({
                keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
            });
            logger.info('✅ Google Speech API client initialized');
            return true;
        } else {
            logger.warn('⚠️ GOOGLE_APPLICATION_CREDENTIALS not set - Google Speech API disabled');
            return false;
        }
    } catch (error) {
        logger.error('❌ Failed to initialize Google Speech API:', error.message);
        return false;
    }
}

/**
 * WebSocket handler for real-time speech recognition
 * 
 * Frontend connects to: ws://localhost:5001/api/speech-stream
 * Sends: Audio chunks in webm/opus format
 * Receives: JSON transcription results
 */
async function handleSpeechStream(ws, req) {
    logger.info('🟢 New Speech Stream connection established');
    
    if (!speechClient) {
        logger.error('🔴 Speech client not initialized');
        ws.close(1011, 'Google Speech API not available');
        return;
    }

    // Stream configuration
    const request = {
        config: {
            encoding: 'LINEAR16', // Will decode from webm/opus to linear PCM
            sampleRateHertz: 48000,
            languageCode: 'en-US',
            enableAutomaticPunctuation: true,
            model: 'latest_long',
            useEnhanced: true,
        },
        interimResults: true, // Enable interim results for real-time display
    };

    let streamingRecognizeStream = null;
    let audioBufferSize = 0;
    let chunkCount = 0;

    try {
        // Create streaming recognition stream
        streamingRecognizeStream = speechClient.streamingRecognize();

        // Send initial config
        streamingRecognizeStream.write({
            streamingConfig: {
                config: request.config,
                interimResults: request.interimResults,
            },
        });

        logger.info('🔵 Streaming config sent to Google Speech API');

        // Handle recognition results
        streamingRecognizeStream.on('data', (data) => {
            const result = data.results[0];
            if (!result) return;

            const transcript = result.alternatives[0]?.transcript || '';
            const isFinal = result.isFinal;

            logger.debug(`📝 Transcript (${isFinal ? 'final' : 'interim'}): ${transcript}`);

            // Send result back to client
            try {
                ws.send(JSON.stringify({
                    results: [{
                        isFinal: isFinal,
                        alternatives: [{
                            transcript: transcript,
                        }],
                    }],
                }));
            } catch (error) {
                logger.error('Failed to send transcription result to client:', error.message);
            }
        });

        // Handle streaming errors
        streamingRecognizeStream.on('error', (error) => {
            logger.error('🔴 Stream recognition error:', error.message);
            ws.close(1011, `Stream error: ${error.message}`);
        });

        // Handle stream end
        streamingRecognizeStream.on('end', () => {
            logger.info('🟡 Stream recognition ended');
            ws.close(1000, 'Recognition stream ended');
        });

        // Handle incoming audio from client
        ws.on('message', (audioChunk) => {
            try {
                if (!audioChunk || audioChunk.length === 0) {
                    return;
                }

                // Convert webm/opus to linear PCM if needed
                // For now, assuming client sends raw PCM audio
                // If sending webm, you'll need to decode first using a library like FFmpeg

                streamingRecognizeStream.write({
                    audioContent: audioChunk,
                });

                audioBufferSize += audioChunk.length;
                chunkCount += 1;

                logger.debug(`📤 Audio chunk received: ${audioChunk.length} bytes (chunk #${chunkCount})`);
            } catch (error) {
                logger.error('Error processing audio chunk:', error.message);
                ws.close(1011, 'Audio processing error');
            }
        });

        // Handle WebSocket close
        ws.on('close', () => {
            logger.info('🟡 Client disconnected', {
                audioBufferSize,
                chunksReceived: chunkCount,
            });

            try {
                if (streamingRecognizeStream) {
                    streamingRecognizeStream.end();
                }
            } catch (error) {
                logger.warn('Error ending stream:', error.message);
            }
        });

        // Handle WebSocket errors
        ws.on('error', (error) => {
            logger.error('🔴 WebSocket error:', error.message);
            try {
                if (streamingRecognizeStream) {
                    streamingRecognizeStream.end();
                }
            } catch (e) {
                // Ignore
            }
        });

        logger.info('✅ Speech stream handler ready');
    } catch (error) {
        logger.error('🔴 Failed to set up speech stream:', error.message);
        ws.close(1011, `Setup error: ${error.message}`);
    }
}

/**
 * Health check endpoint to verify Google Speech API is available
 */
async function getSpeechAPIStatus(req, res) {
    try {
        if (!speechClient) {
            const initialized = await initializeSpeechClient();
            if (!initialized) {
                return res.status(503).json({
                    status: 'unavailable',
                    reason: 'Google Speech API not configured',
                    solution: 'Set GOOGLE_APPLICATION_CREDENTIALS environment variable',
                });
            }
        }

        res.status(200).json({
            status: 'available',
            provider: 'Google Cloud Speech-to-Text',
            config: {
                language: 'en-US',
                sampleRate: 48000,
                model: 'latest_long',
            },
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message,
        });
    }
}

/**
 * Export for use in routes
 */
module.exports = {
    initializeSpeechClient,
    handleSpeechStream,
    getSpeechAPIStatus,
};
