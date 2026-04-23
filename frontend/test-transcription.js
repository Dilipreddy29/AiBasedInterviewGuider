#!/usr/bin/env node

/**
 * TRANSCRIPTION SYSTEM TEST SCRIPT
 * Tests: Web Speech API, fallback modes, and error handling
 * Usage: Open in browser console or run via test UI
 */

const TRANSCRIPTION_TEST = {
    name: 'Transcription System Test',
    version: '1.0.0',
    
    /**
     * Test 1: Check Web Speech API Support
     */
    testWebSpeechSupport() {
        console.log('\n📋 TEST 1: Web Speech API Support');
        console.log('─────────────────────────────────────────────────────────────');
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            console.error('❌ Web Speech API NOT supported');
            console.info('   Browser: ' + navigator.userAgent);
            console.info('   Fallback: Manual input mode will be used');
            return false;
        }
        
        console.log('✅ Web Speech API is supported');
        console.info(`   Browser: ${navigator.userAgent.substring(0, 50)}...`);
        return true;
    },
    
    /**
     * Test 2: Microphone Permission
     */
    async testMicrophoneAccess() {
        console.log('\n🎤 TEST 2: Microphone Permission');
        console.log('─────────────────────────────────────────────────────────────');
        
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            console.log('✅ Microphone access granted');
            console.info('   Audio stream active');
            
            // Stop the stream
            stream.getTracks().forEach(track => track.stop());
            return true;
        } catch (error) {
            console.error(`❌ Microphone access denied: ${error.message}`);
            console.info('   Fix: Check browser permissions for this website');
            return false;
        }
    },
    
    /**
     * Test 3: Transcription Accuracy
     */
    testTranscriptionAccuracy() {
        console.log('\n✍️  TEST 3: Transcription Quality Test');
        console.log('─────────────────────────────────────────────────────────────');
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            console.warn('⚠️  Web Speech API not available - skipping');
            return false;
        }
        
        return new Promise((resolve) => {
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.language = 'en-US';
            
            let finalTranscript = '';
            let testStartTime = Date.now();
            let testResults = {
                interim: [],
                final: [],
                errors: [],
                duration: 0
            };
            
            console.log('🔴 Recording... Please say something (10 seconds)');
            
            recognition.onstart = () => {
                console.log('✅ Recording started');
            };
            
            recognition.onresult = (event) => {
                let interim = '';
                
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript;
                    
                    if (event.results[i].isFinal) {
                        finalTranscript += transcript + ' ';
                        testResults.final.push(transcript);
                        console.log(`✅ Final: "${transcript}"`);
                    } else {
                        interim += transcript;
                        if (!testResults.interim.includes(interim)) {
                            testResults.interim.push(interim);
                            console.log(`🎤 Interim: "${interim}"`);
                        }
                    }
                }
            };
            
            recognition.onerror = (event) => {
                testResults.errors.push({
                    error: event.error,
                    timestamp: Date.now() - testStartTime
                });
                console.warn(`⚠️  Error: ${event.error}`);
            };
            
            recognition.onend = () => {
                testResults.duration = (Date.now() - testStartTime) / 1000;
                console.log('\n✅ Recording stopped\n');
                console.log('📊 Results:');
                console.log(`   Final transcripts: ${testResults.final.length}`);
                console.log(`   Interim updates: ${testResults.interim.length}`);
                console.log(`   Errors: ${testResults.errors.length}`);
                console.log(`   Duration: ${testResults.duration.toFixed(1)}s`);
                console.log(`   Final text: "${finalTranscript.trim()}"`);
                
                if (testResults.errors.length > 0) {
                    console.warn('⚠️  Errors encountered:');
                    testResults.errors.forEach(e => {
                        console.warn(`   - ${e.error} (at ${e.timestamp}ms)`);
                    });
                }
                
                resolve(testResults.final.length > 0);
            };
            
            recognition.start();
            
            // Auto-stop after 10 seconds
            setTimeout(() => {
                recognition.stop();
            }, 10000);
        });
    },
    
    /**
     * Test 4: Error Recovery
     */
    testErrorRecovery() {
        console.log('\n🛡️  TEST 4: Error Recovery');
        console.log('─────────────────────────────────────────────────────────────');
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            console.warn('⚠️  Web Speech API not available - skipping');
            return false;
        }
        
        return new Promise((resolve) => {
            const recognition = new SpeechRecognition();
            let attemptCount = 0;
            let maxAttempts = 3;
            let errorRecovered = false;
            
            console.log(`Testing error recovery (${maxAttempts} attempts)...`);
            
            recognition.continuous = true;
            recognition.interimResults = false;
            recognition.language = 'en-US';
            
            recognition.onerror = (event) => {
                attemptCount++;
                console.log(`  Attempt ${attemptCount}: Error - ${event.error}`);
                
                if (attemptCount < maxAttempts && event.error !== 'network') {
                    console.log(`  Retrying...`);
                    setTimeout(() => {
                        try {
                            recognition.start();
                        } catch (e) {
                            console.warn(`  Could not retry: ${e.message}`);
                        }
                    }, 100);
                } else {
                    errorRecovered = attemptCount > 1;
                    console.log(errorRecovered ? '✅ Error recovery successful' : '❌ Error recovery failed');
                    resolve(errorRecovered);
                }
            };
            
            recognition.onend = () => {
                if (!errorRecovered && attemptCount < maxAttempts) {
                    console.log(`Restarting...`);
                    setTimeout(() => {
                        try {
                            recognition.start();
                        } catch (e) {
                            // Ignore
                        }
                    }, 100);
                }
            };
            
            try {
                recognition.start();
            } catch (e) {
                console.error(`Failed to start: ${e.message}`);
                resolve(false);
            }
            
            // Timeout after 5 seconds
            setTimeout(() => {
                recognition.stop();
                if (!errorRecovered) {
                    console.log('⏱️  Test timeout - stopping');
                    resolve(false);
                }
            }, 5000);
        });
    },
    
    /**
     * Test 5: Fallback Mode Detection
     */
    testFallbackMode() {
        console.log('\n🔄 TEST 5: Fallback Mode Detection');
        console.log('─────────────────────────────────────────────────────────────');
        
        const isBrave = /brave/i.test(navigator.userAgent);
        const isChrome = /chrome/i.test(navigator.userAgent);
        const isFirefox = /firefox/i.test(navigator.userAgent);
        const isSafari = /safari/i.test(navigator.userAgent);
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        console.log('Browser Detection:');
        console.log(`   Brave: ${isBrave ? '✅' : '❌'}`);
        console.log(`   Chrome: ${isChrome ? '✅' : '❌'}`);
        console.log(`   Firefox: ${isFirefox ? '✅' : '❌'}`);
        console.log(`   Safari: ${isSafari ? '✅' : '❌'}`);
        
        console.log('\nTranscription Modes Available:');
        console.log(`   Web Speech API: ${SpeechRecognition ? '✅ Primary' : '❌ Fallback to manual'}`);
        console.log(`   Manual Input: ✅ Always available`);
        
        if (isBrave) {
            console.info('\n💡 Brave Browser Detected:');
            console.info('   Shields may block Web Speech API');
            console.info('   Fix: Disable "Block fingerprinting" in Shields settings');
        }
        
        return SpeechRecognition ? true : false;
    },
    
    /**
     * Run All Tests
     */
    async runAll() {
        console.log('\n═══════════════════════════════════════════════════════════════');
        console.log('🧪 TRANSCRIPTION SYSTEM TEST SUITE');
        console.log('═══════════════════════════════════════════════════════════════');
        
        const results = {};
        
        results.webSpeechSupport = this.testWebSpeechSupport();
        results.fallbackMode = this.testFallbackMode();
        
        if (results.webSpeechSupport) {
            results.microphoneAccess = await this.testMicrophoneAccess();
            
            if (results.microphoneAccess) {
                console.log('\n⏳ Starting transcription accuracy test...');
                results.transcriptionAccuracy = await this.testTranscriptionAccuracy();
                results.errorRecovery = await this.testErrorRecovery();
            }
        }
        
        this.printSummary(results);
    },
    
    printSummary(results) {
        console.log('\n═══════════════════════════════════════════════════════════════');
        console.log('📊 TEST SUMMARY');
        console.log('═══════════════════════════════════════════════════════════════\n');
        
        const tests = [
            ['Web Speech Support', results.webSpeechSupport],
            ['Fallback Mode Available', results.fallbackMode],
            ['Microphone Access', results.microphoneAccess],
            ['Transcription Accuracy', results.transcriptionAccuracy],
            ['Error Recovery', results.errorRecovery]
        ];
        
        tests.forEach(([name, passed]) => {
            if (passed === undefined) {
                console.log(`⊘  ${name} (skipped)`);
            } else {
                console.log(`${passed ? '✅' : '❌'} ${name}`);
            }
        });
        
        const allPassed = Object.values(results).filter(r => r !== undefined).every(r => r);
        console.log('\n' + (allPassed ? '✅ Transcription system is working properly!' : '⚠️  Some issues detected - check above'));
        console.log('═══════════════════════════════════════════════════════════════\n');
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TRANSCRIPTION_TEST;
}

// Auto-run if in browser console
if (typeof window !== 'undefined' && window.SpeechRecognition) {
    console.log('💡 To run transcription tests, execute: TRANSCRIPTION_TEST.runAll()');
}
