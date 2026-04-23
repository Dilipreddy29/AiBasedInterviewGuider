// Script to download Face-API.js models
import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODELS_DIR = path.join(__dirname, 'public', 'models');
const BASE_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';

const models = [
    'tiny_face_detector_model-weights_manifest.json',
    'tiny_face_detector_model-shard1',
    'face_expression_model-weights_manifest.json',
    'face_expression_model-shard1',
    'face_landmark_68_model-weights_manifest.json',
    'face_landmark_68_model-shard1'
];

// Create models directory if it doesn't exist
if (!fs.existsSync(MODELS_DIR)) {
    fs.mkdirSync(MODELS_DIR, { recursive: true });
    console.log('✅ Created models directory');
}

function downloadFile(url, dest) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download ${url}: ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => {});
            reject(err);
        });
    });
}

async function downloadModels() {
    console.log('📥 Downloading Face-API.js models...\n');
    
    for (const model of models) {
        const url = `${BASE_URL}/${model}`;
        const dest = path.join(MODELS_DIR, model);
        
        try {
            console.log(`⏳ Downloading ${model}...`);
            await downloadFile(url, dest);
            console.log(`✅ Downloaded ${model}`);
        } catch (error) {
            console.error(`❌ Failed to download ${model}:`, error.message);
        }
    }
    
    console.log('\n✅ All models downloaded successfully!');
    console.log(`📁 Models location: ${MODELS_DIR}`);
}

downloadModels().catch(console.error);
