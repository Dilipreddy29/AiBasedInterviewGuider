/**
 * Google Speech API Routes
 * WebSocket endpoint for real-time transcription
 */

const express = require('express');
const router = express.Router();
const {
    handleSpeechStream,
    getSpeechAPIStatus,
    initializeSpeechClient,
} = require('../services/googleSpeechService');

const logger = require('../utils/logger'); // Adjust path as needed

/**
 * Health check - Is Google Speech API available?
 * GET /api/speech/status
 */
router.get('/speech/status', async (req, res) => {
    try {
        // Try to initialize if not already done
        await initializeSpeechClient();
        getSpeechAPIStatus(req, res);
    } catch (error) {
        logger.error('Error checking speech API status:', error);
        res.status(500).json({
            status: 'error',
            message: error.message,
        });
    }
});

/**
 * WebSocket handler for real-time transcription
 * WS /api/speech-stream
 * 
 * Note: This requires express-ws middleware
 * 
 * In your server.js:
 * const expressWs = require('express-ws');
 * expressWs(app);
 */
router.ws('/speech-stream', async (ws, req) => {
    try {
        await initializeSpeechClient();
        await handleSpeechStream(ws, req);
    } catch (error) {
        logger.error('WebSocket error:', error);
        ws.close(1011, error.message);
    }
});

module.exports = router;
