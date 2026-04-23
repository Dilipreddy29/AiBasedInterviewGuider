import { pipeline, env } from '@xenova/transformers';

// Setup environment for the worker
env.allowLocalModels = false;     // Force fetching from HuggingFace hub if not cached
env.useBrowserCache = true;       // Store model locally after first 40MB download
env.backends.onnx.wasm.numThreads = 1; // Prevent thread contention in worker

let transcriber = null; // Singleton instance

class PipelineSingleton {
    static async getInstance(progress_callback = null) {
        if (transcriber === null) {
            // Instantiate the Xenova Whisper-tiny English model
            // Very fast, runs completely in the browser cache.
            transcriber = pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
                progress_callback,
            });
        }
        return transcriber;
    }
}

// Receive raw 16kHz Float32Array audio from the main thread
self.addEventListener('message', async (event) => {
    const { action, audioData } = event.data;

    if (action === 'transcribe') {
        try {
            self.postMessage({ status: 'loading' });
            
            // 1. Ensure Model is Loaded
            const pipelineInstance = await PipelineSingleton.getInstance((x) => {
                // Return download progress (e.g. 0 to 100%) so UI can show a loading bar first time
                self.postMessage({ status: 'progress', data: x });
            });

            self.postMessage({ status: 'transcribing' });
            
            // 2. Transcribe Audio!
            const result = await pipelineInstance(audioData, {
                chunk_length_s: 30, // Processes in chunks for long audios
                stride_length_s: 5,
                language: 'english',
                task: 'transcribe',
            });

            // 3. Return the text! Zero cloud API calls needed.
            self.postMessage({ status: 'complete', transcript: result.text });
            
        } catch (error) {
            self.postMessage({ status: 'error', error: error.message || error.toString() });
        }
    }
});
