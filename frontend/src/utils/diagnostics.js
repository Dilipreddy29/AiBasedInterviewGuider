/**
 * Browser API Diagnostics
 * Helps identify why Web Speech API or audio streaming fails
 */

export const runDiagnostics = () => {
    const report = {
        timestamp: new Date().toISOString(),
        browser: {
            userAgent: navigator.userAgent,
            language: navigator.language,
            onLine: navigator.onLine,
            platform: navigator.platform,
        },
        speechApi: {},
        audioApi: {},
        permissions: {},
    };

    // Check Web Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    report.speechApi.supported = !!SpeechRecognition;
    if (SpeechRecognition) {
        try {
            const recognition = new SpeechRecognition();
            report.speechApi.properties = {
                continuous: recognition.continuous,
                interimResults: recognition.interimResults,
                language: recognition.language,
            };
        } catch (e) {
            report.speechApi.error = e.message;
        }
    }

    // Check Audio API
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    report.audioApi.supported = !!AudioContext;
    if (AudioContext) {
        try {
            const ctx = new AudioContext();
            report.audioApi.state = ctx.state;
            report.audioApi.sampleRate = ctx.sampleRate;
        } catch (e) {
            report.audioApi.error = e.message;
        }
    }

    // Check getUserMedia
    report.mediaDevices = {
        supported: !!navigator.mediaDevices?.getUserMedia,
    };

    // Check permissions
    if (navigator.permissions) {
        navigator.permissions.query({ name: 'microphone' })
            .then(status => {
                report.permissions.microphone = status.state;
            })
            .catch(e => {
                report.permissions.microphoneError = e.message;
            });
    }

    console.log('🔍 Browser Diagnostics Report:', report);
    return report;
};

export const isBraveProtectionsBlocking = () => {
    // Brave can block certain APIs
    const issues = [];
    
    if (!navigator.mediaDevices?.getUserMedia) {
        issues.push('❌ getUserMedia not available (mic access blocked)');
    }
    
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) {
        issues.push('❌ Web Speech API not available');
    }

    if (!navigator.permissions?.query) {
        issues.push('⚠️ Permissions API not available (Brave shield blocking)');
    }

    return issues;
};
