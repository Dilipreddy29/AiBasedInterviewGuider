const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { getEnv } = require('./config/env');
const { errorHandler } = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const questionRoutes = require('./routes/questionRoutes');
const resultRoutes = require('./routes/resultRoutes');
const adminRoutes = require('./routes/adminRoutes');

const { ensureDefaultQuestions } = require('./services/autoSeeder');

const app = express();

// Validate env early (fail fast)
const ENV = getEnv();

// Connect to MongoDB, then auto-seed questions if needed
connectDB().then(() => {
    ensureDefaultQuestions().catch(err => 
        console.error('Auto-seed warning:', err.message)
    );
});

// Security & utility middleware
const compression = require('compression');
app.use(compression());
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
    origin: [ENV.FRONTEND_URL, 'http://127.0.0.1:5173', 'http://localhost:5173'],
    credentials: true
}));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // Limit each IP to 200 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests from this IP, please try again after 15 minutes' }
});

app.use('/api', limiter); // Apply rate limiting
app.use(mongoSanitize()); // Prevent NoSQL injection
app.use(xss()); // Prevent XSS by sanitizing req.body, req.query, req.params

app.use(morgan('dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files for uploaded recordings
app.use('/uploads', express.static('uploads'));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/test-gemini', require('./controllers/interviewController').testGemini);

// Telemetry endpoint for ErrorBoundary
app.post('/api/log-error', (req, res) => {
    try {
        const timestamp = new Date().toISOString();
        const logEntry = `\n\n🚨 [${timestamp}] UI FATAL CRASH INTERCEPTED:\nMessage: ${req.body.message || 'unknown'}\nStack: ${req.body.stack || 'N/A'}\nComponent: ${req.body.componentStack || 'N/A'}`;
        require('fs').appendFileSync('ui_error.log', logEntry);
    } catch (err) {
        console.error('Failed to write UI error log:', err.message);
    }
    res.send('ok');
});

// Error handler (must be last)
app.use(errorHandler);

const PORT = ENV.PORT;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});

module.exports = app;
