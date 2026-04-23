const axios = require('axios');

// ─────────────────────────────────────────────────────────────────────────────
//  LOCAL HEURISTIC FALLBACK ENGINE
//  Used when Gemini API is unavailable / rate-limited / key missing.
// ─────────────────────────────────────────────────────────────────────────────

// Enhanced filler words list — Phase 1 improvement
const FILLER_WORDS = [
    'um', 'uh', 'uhh', 'umm',                           // Hesitations
    'like', 'basically', 'literally', 'you know',       // Common fillers
    'kinda', 'sorta', 'kind of', 'sort of',             // Softeners (NEW)
    'actually', 'right', 'anyway',                      // Discourse markers
    'i mean', 'you know what', 'well', 'so',            // Connectors (NEW)
    'err', 'erm', 'ahh', 'ahhh'                         // Extended hesitations (NEW)
];

const countFillers = (text) => {
    if (!text) return 0;
    const lower = text.toLowerCase();
    return FILLER_WORDS.reduce((n, w) => {
        const regex = new RegExp(`\\\\b${w}\\\\b`, 'g');
        const matches = lower.match(regex);
        return n + (matches ? matches.length : 0);
    }, 0);
};



const localHeuristicEval = (transcription, questionText) => {
    const text = (transcription || '').trim();
    const wordCount = text ? text.split(/\s+/).length : 0;
    const fillerCount = countFillers(text);
    const hasNumbers = /\d+/.test(text);
    const questionWords = (questionText || '').toLowerCase().split(/\s+/).filter(w => w.length > 4);
    const keywordHits = questionWords.filter(w => text.toLowerCase().includes(w)).length;
    const keywordRatio = questionWords.length > 0 ? keywordHits / questionWords.length : 0;

    // Content score — more lenient, reward correct concepts
    let contentScore = 65;  // Bumped from 50 baseline
    if (wordCount > 150) contentScore += 20;
    else if (wordCount > 80)  contentScore += 15;  // Increased from 12
    else if (wordCount > 30)  contentScore += 8;   // Increased from 5
    else if (wordCount < 10)  contentScore -= 15;  // Reduced penalty from -20

    contentScore += Math.round(keywordRatio * 20);
    if (hasNumbers) contentScore += 8;  // Increased from 5
    contentScore = Math.min(95, Math.max(40, contentScore));  // Raised floor from 10

    // Clarity — more forgiving on fillers
    let clarityScore = 80;
    clarityScore -= fillerCount * 2;  // Reduced penalty from 4
    clarityScore = Math.min(95, Math.max(50, clarityScore));  // Raised floor from 20

    // Confidence — based on assertive language
    // Phase 1 improvement: Handle negations (reduce score if preceded by "not", "didn't", "couldn't")
    const assertiveWords = ['i believe', 'i am confident', 'i have', 'i built', 'i led', 'i designed', 'i achieved', 'i successfully', 'i delivered'];
    let assertiveCount = 0;
    
    for (const word of assertiveWords) {
        const regex = new RegExp(`(not|didn't|couldn't|wasn't|won't|can't)\\s+[^.]*?${word.replace(/\s+/g, '\\s+')}`);
        if (regex.test(text.toLowerCase())) {
            // Negation detected — don't count this assertion
            continue;
        }
        if (text.toLowerCase().includes(word)) {
            assertiveCount++;
        }
    }
    
    let confidenceScore = 65 + assertiveCount * 5;  // Bumped from 60, reduced multiplier from 6
    confidenceScore = Math.min(90, Math.max(45, confidenceScore));  // Raised floor from 30

    // Filler words score (inverse) — more forgiving
    const fillerScore = Math.max(50, 100 - fillerCount * 5);  // Reduced penalty from 8, raised floor from 20

    // Overall — content-weighted, MORE LENIENT
    const overallAnswerScore = Math.round(
        contentScore  * 0.50 +
        clarityScore  * 0.25 +
        confidenceScore * 0.15 +
        fillerScore   * 0.10
    );

    // Feedback
    const feedbackParts = [];
    if (wordCount < 30) feedbackParts.push('Consider providing a bit more detail — aim for 50+ words.');
    if (fillerCount > 5) feedbackParts.push(`Filler words detected (${fillerCount}x) — practice replacing them with intentional pauses.`);
    if (keywordRatio > 0.5) feedbackParts.push('Good relevance to the question topic.');

    const finalFeedback = feedbackParts.length > 0
        ? feedbackParts.join(' ')
        : 'Good response. Consider adding a specific example next time for even stronger impact.';

    return {
        content_score:      contentScore,
        clarity_score:      clarityScore,
        confidence_score:   confidenceScore,
        filler_words_score: fillerScore,
        final_rating:       overallAnswerScore >= 75 ? 'Strong' : overallAnswerScore >= 60 ? 'Average' : 'Needs Improvement',
        final_feedback:     finalFeedback,
        // Legacy compat fields
        relevanceScore:     contentScore,
        depthScore:         contentScore,
        communicationScore: clarityScore,
        exampleScore:       Math.min(80, contentScore + 10),
        overallAnswerScore,
        detailedFeedback:   finalFeedback,
        _source:            'local_heuristic'
    };
};

// ─────────────────────────────────────────────────────────────────────────────
//  API CALLERS (with exponential backoff + smart retry)
// ─────────────────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const callGemini = async (prompt, apiKey, keyName = 'primary') => {
    // Try models most likely to be available in free tier first
    const models = [
        'gemini-2.5-flash',
        'gemini-2.0-flash',
        'gemini-1.5-flash',
        'gemini-1.5-pro'
    ];

    for (const model of models) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        let lastErr;
        let isAuthError = false;

        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                const response = await axios.post(
                    url,
                    {
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: {
                            temperature: 0.1,
                            responseMimeType: 'application/json'
                        }
                    },
                    { timeout: 25000 }
                );

                const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (!text) throw new Error('Empty response from Gemini');
                console.log(`[aiService] ✅ Success with ${keyName} key, model ${model}`);
                return text;

            } catch (err) {
                lastErr = err;
                const status = err?.response?.status;

                // Don't retry on auth errors — the key is wrong, switch to backup
                if (status === 400 || status === 401 || status === 403) {
                    console.error(`[aiService] Auth error (${status}) with ${keyName} key on model ${model}:`, err.response?.data?.error?.message || err.message);
                    isAuthError = true;
                    break; // Try next model or next key
                }

                // Rate limit — back off before retry
                if (status === 429) {
                    const waitMs = attempt * 3000;
                    console.warn(`[aiService] Rate limited on ${keyName} key. Waiting ${waitMs}ms before retry ${attempt}...`);
                    await sleep(waitMs);
                    continue;
                }

                // Network / timeout — short backoff
                if (attempt < 3) {
                    await sleep(attempt * 1000);
                }
            }
        }

        if (lastErr) {
            console.warn(`[aiService] Model ${model} failed with ${keyName} key:`, lastErr.message);
        }
    }

    throw new Error(`All Gemini models exhausted for ${keyName} key`);
};

const callOpenAI = async (prompt, apiKey) => {
    const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.1,
            response_format: { type: 'json_object' }
        },
        {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            timeout: 25000
        }
    );
    const text = response.data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty response from OpenAI');
    return text;
};

const callGrok = async (prompt, apiKey) => {
    const response = await axios.post(
        'https://api.x.ai/v1/chat/completions',
        {
            model: 'grok-2-latest',
            messages: [
                { role: 'system', content: 'You are a technical interviewer API that returns strict JSON objects.' },
                { role: 'user', content: prompt }
            ],
            temperature: 0.1
        },
        {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            timeout: 25000
        }
    );
    const text = response.data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty response from Grok');
    return text;
};

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN EXPORT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Evaluates an interview answer using a robust multi-model fallback chain 
 * (Gemini -> OpenAI -> Grok), with local heuristic as a last resort.
 *
 * @param {string} transcription - The candidate's spoken answer (transcribed)
 * @param {string} questionText  - The interview question
 * @returns {Promise<Object>}      Normalized evaluation object
 */
exports.evaluateAnswer = async (transcription, questionText) => {
     const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
     const GEMINI_API_KEY_2 = process.env.GEMINI_API_KEY_2 || '';
     const GEMINI_API_KEY_3 = process.env.GEMINI_API_KEY_3 || '';
     const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
     const GROK_API_KEY = process.env.GROK_API_KEY || '';

     console.log('\n' + '='.repeat(60));
     console.log('[geminiService] EVALUATE ANSWER CALLED');
     console.log('='.repeat(60));
     console.log('[geminiService] Question:', questionText?.substring(0, 80));
     console.log('[geminiService] Transcription length:', transcription?.length || 0);
     console.log('[geminiService] Transcription preview:', transcription?.substring(0, 100) || '(empty)');
     console.log('[geminiService] API Keys available:', {
         gemini_primary: !!GEMINI_API_KEY,
         gemini_secondary: !!GEMINI_API_KEY_2,
         gemini_tertiary: !!GEMINI_API_KEY_3,
         openai: !!OPENAI_API_KEY,
         grok: !!GROK_API_KEY
     });

    // Guard: if no meaningful transcript, run heuristics directly
    const cleanTranscript = (transcription || '').trim();
    const isEmptyTranscript = !cleanTranscript ||
        cleanTranscript === 'Transcription unavailable.' ||
        cleanTranscript === 'Transcription failed.' ||
        cleanTranscript === 'Error transcribing audio locally.' ||
        cleanTranscript.length < 5;

    // ── Heuristic path (empty transcript) ──────────
    if (isEmptyTranscript) {
        console.warn(`[geminiService] Using local heuristic (empty_transcript). Reason: "${cleanTranscript.substring(0, 50)}"`);
        const heuristicResult = localHeuristicEval(cleanTranscript, questionText);
        console.log('\n' + '='.repeat(60));
        console.log('[LOCAL HEURISTIC] FALLBACK EVALUATION (empty transcript)');
        console.log('='.repeat(60));
        console.log('[LOCAL HEURISTIC] Overall Score:', heuristicResult.overallAnswerScore);
        console.log('[LOCAL HEURISTIC] Content Score:', heuristicResult.content_score);
        console.log('[LOCAL HEURISTIC] Clarity Score:', heuristicResult.clarity_score);
        console.log('='.repeat(60));
        return heuristicResult;
    }

    if (!GEMINI_API_KEY && !OPENAI_API_KEY && !GROK_API_KEY) {
        console.warn(`[geminiService] No API keys available. Using local heuristic.`);
        const heuristicResult = localHeuristicEval(cleanTranscript, questionText);
        console.log('\n' + '='.repeat(60));
        console.log('[LOCAL HEURISTIC] FALLBACK EVALUATION (no API keys)');
        console.log('='.repeat(60));
        console.log('[LOCAL HEURISTIC] Overall Score:', heuristicResult.overallAnswerScore);
        console.log('='.repeat(60));
        return heuristicResult;
    }

    console.log('[geminiService] Will attempt API evaluation with transcript');
    console.log('-'.repeat(60));

    // ── API Prompt ───────────────────────────────────────────
    const prompt = `You are a fair and encouraging technical interviewer evaluating a candidate's spoken answer.

QUESTION: "${questionText}"
CANDIDATE ANSWER: "${cleanTranscript}"

Grade the answer with a focus on rewarding correct conceptual understanding. Return ONLY a raw JSON object with NO markdown, NO code fences, NO extra text.

Scoring guidelines:
- Correct core concepts = 60+ points (the foundation)
- Clear, well-structured explanation = +15-20 points
- Concrete examples, details, metrics = +15-20 points (bonus, not required)
- Good articulation, minimal fillers = +10 points (bonus)

Required JSON schema (all values 0-100 integers except final_rating and final_feedback):
{
  "content_score": <Integer 0-100. Reward correct conceptual understanding. 60+ for good concepts, up to 100 with examples>,
  "clarity_score": <Integer 0-100. How well-organized and clearly explained>,
  "confidence_score": <Integer 0-100. How confident and assertive the delivery sounds>,
  "filler_words_score": <Integer 0-100. 100 = no fillers, 0 = excessive filler words like um/uh/like>,
  "final_feedback": "<2-3 sentence professional feedback highlighting key strengths and ONE specific area for improvement>",
  "final_rating": "<one of: Exceptional | Strong | Average | Needs Improvement>",
  "relevanceScore": <same as content_score>,
  "depthScore": <Integer 0-100. How thorough the explanation is>,
  "communicationScore": <same as clarity_score>,
  "exampleScore": <Integer 0-100. Use of examples. Don't penalize heavily if missing>,
  "overallAnswerScore": <Integer 0-100. Weighted: content 50%, clarity 25%, confidence 15%, filler 10%>. Aim for 70-85 range for decent answers with correct concepts.,
  "detailedFeedback": "<same as final_feedback>"
}`;

     // ── Fallback Execution Loop ─────────────────────────────
    
    let rawText = null;
    let usedSource = 'unknown';

    // 1. Try Gemini Primary Key First
    if (!rawText && GEMINI_API_KEY) {
        try {
            console.log('[aiService] Attempting Gemini evaluation with PRIMARY key...');
            rawText = await callGemini(prompt, GEMINI_API_KEY, 'primary');
            usedSource = 'gemini_primary';
        } catch (err) {
            console.warn(`[aiService] Gemini PRIMARY key failed. Error: ${err.message}`);
        }
    }

    // 2. Try Gemini Secondary Key
     if (!rawText && GEMINI_API_KEY_2) {
         try {
             console.log('[aiService] Attempting Gemini evaluation with SECONDARY key...');
             rawText = await callGemini(prompt, GEMINI_API_KEY_2, 'secondary');
             usedSource = 'gemini_secondary';
         } catch (err) {
             console.warn(`[aiService] Gemini SECONDARY key failed. Error: ${err.message}`);
         }
     }

     // 2b. Try Gemini Tertiary Key
     if (!rawText && GEMINI_API_KEY_3) {
         try {
             console.log('[aiService] Attempting Gemini evaluation with TERTIARY key...');
             rawText = await callGemini(prompt, GEMINI_API_KEY_3, 'tertiary');
             usedSource = 'gemini_tertiary';
         } catch (err) {
             console.warn(`[aiService] Gemini TERTIARY key failed. Error: ${err.message}`);
         }
     }


    // 5. Fallback to Local Heuristics if all APIs skipped or failed
    if (!rawText) {
        console.error('[aiService] All AI APIs failed. Falling back to local heuristic computing.');
        return {
            ...localHeuristicEval(cleanTranscript, questionText),
            _source: 'local_heuristic_fallback_all_failed'
        };
    }

    try {
        console.log(`[aiService] Raw response from ${usedSource}:`, rawText.substring(0, 200));

        let parsed;
        try {
            // Strip markdown code blocks if model returned them despite instructions
            const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
            parsed = JSON.parse(cleaned);
        } catch (parseErr) {
            console.error(`[aiService] JSON parse failed from ${usedSource}. Falling back to heuristics. Raw:`, rawText.substring(0, 300));
            return localHeuristicEval(cleanTranscript, questionText);
        }

        // Ensure all expected fields are present
        const safe = (v, fallback) => (typeof v === 'number' && !isNaN(v)) ? Math.round(Math.min(100, Math.max(0, v))) : fallback;

        const contentScore      = safe(parsed.content_score, safe(parsed.relevanceScore, 65));
        const clarityScore      = safe(parsed.clarity_score, safe(parsed.communicationScore, 65));
        const confidenceScore   = safe(parsed.confidence_score, 65);
        const fillerScore       = safe(parsed.filler_words_score, 75);
        const overallAnswerScore = safe(parsed.overallAnswerScore,
            Math.round(contentScore * 0.50 + clarityScore * 0.25 + confidenceScore * 0.15 + fillerScore * 0.10)
        );

        console.log('\n' + '='.repeat(60));
        console.log('[GEMINI API] EVALUATION COMPLETE');
        console.log('='.repeat(60));
        console.log('[GEMINI API] Source:', usedSource.toUpperCase());
        console.log('[GEMINI API] Overall Answer Score:', overallAnswerScore);
        console.log('[GEMINI API] Content Score:', contentScore);
        console.log('[GEMINI API] Clarity Score:', clarityScore);
        console.log('[GEMINI API] Confidence Score:', confidenceScore);
        console.log('[GEMINI API] Filler Words Score:', fillerScore);
        console.log('[GEMINI API] Rating:', parsed.final_rating || 'N/A');
        console.log('[GEMINI API] Feedback:', (parsed.final_feedback || parsed.detailedFeedback || '').substring(0, 100));
        console.log('='.repeat(60));

        return {
            content_score:      contentScore,
            clarity_score:      clarityScore,
            confidence_score:   confidenceScore,
            filler_words_score: fillerScore,
            final_feedback:     parsed.final_feedback || parsed.detailedFeedback || 'Good attempt. Focus on adding structured examples.',
            final_rating:       parsed.final_rating   || (overallAnswerScore >= 75 ? 'Strong' : overallAnswerScore >= 55 ? 'Average' : 'Needs Improvement'),
            // Legacy compat
            relevanceScore:     contentScore,
            depthScore:         safe(parsed.depthScore, contentScore),
            communicationScore: clarityScore,
            exampleScore:       safe(parsed.exampleScore, 65),
            overallAnswerScore,
            detailedFeedback:   parsed.final_feedback || parsed.detailedFeedback || 'Good attempt.',
            _source:            usedSource
        };

    } catch (err) {
        console.error(`[aiService] Processing failed — falling back to local heuristic. Error:`, err.message);
        return {
            ...localHeuristicEval(cleanTranscript, questionText),
            _source: 'local_heuristic_fallback_parse_fail',
            _error:  err.message
        };
    }
};
