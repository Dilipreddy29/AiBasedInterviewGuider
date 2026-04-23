/**
 * Console Filter - Suppresses external library warnings
 * while preserving critical errors and our app's logging
 */

const SUPPRESSED_PATTERNS = [
    // React warnings and DevTools
    /React does not recognize the.*prop/i,
    /Warning: ReactDOM.render/i,
    /React Hook.*useEffect/i,
    /installHook/i,
    /React DevTools/i,
    /componentDidCatch/i,
    
    // Face-API warnings and errors
    /xnnpack/i,
    /OpenGL error/i,
    /Box.constructor/i,
    /expected box to be IBoundingBox/i,
    /feedback manager/i,
    /landmark projection/i,
    /Sets FaceBlendshapesGraph/i,
    /face-api error/i,
    /Uncaught.*Error: Box/i,
    /failed.*face detection/i,
    /rescaleRect/i,
    
    // MediaPipe warnings
    /NN ops interpreter/i,
    /Module.arguments/i,
    /WASM module not found/i,
    /Falling back to/i,
    /Video not ready/i,
    /Interval.*Video not ready/i,
    /W\d+\s+\d+:\d+:\d+/i,  // MediaPipe W-format logs (W0406 17:32:42)
    
    // TensorFlow warnings
    /backend.*GPU/i,
    /WebGL context/i,
    /tfjs.*warning/i,
    /Created TensorFlow Lite/i,
    /GL version/i,
    /Graph successfully started/i,
    /delegated/i,
    
    // WASM and WebGL
    /wasm/i,
    /webgl/i,
    /shader/i,
    /GPU/i,
    
    // Generic library noise
    /^\[.*\].*WARN/i,
    /^\[.*\].*DEBUG/i,
    /^\[.*\].*INFO/i,
];

const ALLOWED_ERRORS = [
    // Only show errors that matter to users
    /not supported in this browser/i,
    /permission.*denied/i,
    /network.*error/i,
    /failed to fetch/i,
    /timeout/i,
    /submission failed/i,
    /error.*initialization/i,
];

/**
 * Check if a message should be filtered out
 */
const shouldSuppress = (message) => {
    if (!message || typeof message !== 'string') return false;
    
    // Always show if it matches allowed errors
    for (const pattern of ALLOWED_ERRORS) {
        if (pattern.test(message)) return false;
    }
    
    // Suppress if it matches suppressed patterns
    for (const pattern of SUPPRESSED_PATTERNS) {
        if (pattern.test(message)) return true;
    }
    
    return false;
};

/**
 * Initialize console filtering
 * Call this at app startup (in main.jsx)
 */
export const initConsoleFilter = () => {
    const originalWarn = console.warn;
    const originalError = console.error;
    const originalLog = console.log;
    
    // Override console.warn
    console.warn = function (...args) {
        const message = args[0]?.toString?.() || '';
        
        if (!shouldSuppress(message)) {
            originalWarn.apply(console, args);
        }
    };
    
    // Override console.error - suppress non-critical errors
    console.error = function (...args) {
        const message = args[0]?.toString?.() || '';
        
        // Suppress if it's a known library error
        if (shouldSuppress(message)) {
            return;
        }
        
        // Allow errors that appear to be user-facing
        originalError.apply(console, args);
    };
    
    // Override console.log to filter debug spam
    console.log = function (...args) {
        const message = args[0]?.toString?.() || '';
        
        // Suppress verbose logging patterns
        if (/^\[.*\].*DEBUG|^\[.*\].*TRACE|Video not ready|Interval.*Video/i.test(message)) {
            return;
        }
        
        originalLog.apply(console, args);
    };
    
    // Handle uncaught errors and promise rejections
    window.onerror = function(message, source, lineno, colno, error) {
        // Suppress library errors
        if (shouldSuppress(message)) {
            return true; // Prevent default error handling
        }
        
        // Suppress Face-API Box errors specifically
        if (error && error.stack && error.stack.includes('Box.constructor')) {
            return true;
        }
        
        // Let other errors propagate
        return false;
    };
    
    // Suppress unhandled promise rejections from libraries
    window.onunhandledrejection = function(event) {
        const message = event.reason?.message || event.reason?.toString?.() || '';
        
        // Suppress library-related rejections
        if (shouldSuppress(message) || message.includes('Box') || message.includes('rescaleRect')) {
            event.preventDefault();
        }
    };
};

export default initConsoleFilter;
