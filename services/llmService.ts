import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { generateText, streamText } from 'ai';
import { z } from 'zod';
import { WordAnalysis, AnalysisSection } from '../types';
import { useSettingsStore, Prompts } from '../stores/useSettingsStore';

// --- Helper: Clean LLM Output ---
function cleanJsonOutput(text: string): string {
  let clean = text;

  // 1. Remove thinking blocks aggressively
  // Handle standard case: <think>...</think>
  clean = clean.replace(/<think>[\s\S]*?<\/think>/gi, "");
  
  // Handle edge case: Unclosed <think> tag (e.g. stream cut off or model hallucination)
  // If we see <think> but no </think> later, discard everything from <think> onwards
  const thinkIndex = clean.indexOf('<think>');
  const thinkEndIndex = clean.indexOf('</think>');
  if (thinkIndex !== -1 && thinkEndIndex === -1) {
    clean = clean.substring(0, thinkIndex);
  }

  // 2. Remove markdown code blocks
  clean = clean.replace(/```(?:json)?/gi, "").trim();
  
  // 3. Locate the start of JSON
  const firstBrace = clean.indexOf('{');
  const firstBracket = clean.indexOf('[');
  
  let startIndex = -1;
  if (firstBrace !== -1 && firstBracket !== -1) {
    startIndex = Math.min(firstBrace, firstBracket);
  } else if (firstBrace !== -1) startIndex = firstBrace;
  else if (firstBracket !== -1) startIndex = firstBracket;

  // If no JSON start found, return original trimmed text to let JSON.parse throw a meaningful error
  if (startIndex === -1) return clean;

  // 4. Stack-based extraction to find the CORRECT end of the JSON structure
  // This avoids issues where `lastIndexOf` grabs a brace from trailing text/garbage.
  const startChar = clean[startIndex];
  const openChar = startChar;
  const closeChar = startChar === '{' ? '}' : ']';
  
  let depth = 0;
  let inString = false;
  let escape = false;
  let endIndex = -1;

  for (let i = startIndex; i < clean.length; i++) {
    const char = clean[i];

    // Handle Escape Sequences
    if (escape) {
      escape = false;
      continue;
    }
    if (char === '\\') {
      escape = true;
      continue;
    }

    // Handle Strings
    if (char === '"') {
      inString = !inString;
      continue;
    }

    // Handle Structure
    if (!inString) {
      if (char === openChar) {
        depth++;
      } else if (char === closeChar) {
        depth--;
        if (depth === 0) {
          endIndex = i;
          break;
        }
      }
    }
  }
  
  if (endIndex !== -1) {
    return clean.substring(startIndex, endIndex + 1);
  }
  
  // Fallback: If we couldn't find a matching close brace (incomplete JSON),
  // return from start. JSON.parse will fail, but it's better than nothing.
  return clean.substring(startIndex);
}

// --- Configuration ---

const getClient = () => {
  const { apiKey, baseUrl, useDefaultAI } = useSettingsStore.getState();
  
  // Use default AI from environment variables if enabled
  const effectiveKey = useDefaultAI 
    ? (import.meta.env.VITE_AI_API_KEY || '')
    : (apiKey || '');
  
  if (!effectiveKey.trim()) {
    throw new Error("MISSING_API_KEY");
  }
  
  const effectiveBaseUrl = useDefaultAI
    ? 'https://openrouter.ai/api/v1' // Default for env-based AI
    : (baseUrl || 'https://openrouter.ai/api/v1');
  
  const openrouter = createOpenRouter({
    apiKey: effectiveKey,
    baseURL: effectiveBaseUrl,
  });
  
  return openrouter;
};

const getPrompt = (key: keyof Prompts, replacements: Record<string, string> = {}) => {
  let prompt = useSettingsStore.getState().prompts[key];
  for (const [k, v] of Object.entries(replacements)) {
    prompt = prompt.replace(`{{${k}}}`, v);
  }
  return prompt;
};

// --- Zod Schemas (Strict Typing) ---

const baseInfoSchema = z.object({
  word: z.string().optional().default(''),
  phonetic: z.string().optional().default(''),
  definition_cn: z.string().optional().default(''),
  definition_en: z.string().optional().default(''),
  tags: z.array(z.string()).optional().default([]),
});

const mnemonicSchema = z.object({
  best_mnemonic: z.string().describe("The single most effective memory aid explained in Chinese.").optional().default(''),
});

const etymologySchema = z.object({
  etymology: z.array(z.object({
    root: z.string().optional().default(''),
    meaning: z.string().optional().default(''),
  })).optional().default([]),
  origin_story: z.string().describe("Short origin story in Chinese.").optional().default(''),
});

const examplesSchema = z.object({
  examples: z.array(z.object({
    en: z.string().optional().default(''),
    cn: z.string().optional().default(''),
  })).optional().default([]),
});

const relationsSchema = z.object({
  synonyms: z.array(z.string()).optional().default([]),
  confusing_words: z.array(z.object({
    word: z.string().optional().default(''),
    distinction: z.string().optional().default(''),
  })).optional().default([]),
});

// Handle both { words: [...] } and plain [...] array from LLM
const recommendationSchema = z.union([
  z.object({
    words: z.array(z.string()),
  }),
  z.array(z.string()).transform((words) => ({ words })),
]);

// --- Timeout Helper ---
const TIMEOUT_MS = 10000; // 10 seconds

const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = TIMEOUT_MS): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error("REQUEST_TIMEOUT")), timeoutMs);
    })
  ]);
};

// --- Error Handling Helper ---
const normalizeError = (e: any): never => {
   // Check for timeout
   if (e.message === "REQUEST_TIMEOUT") {
      throw new Error("REQUEST_TIMEOUT");
   }
   
   // Check for known 401 patterns from Vercel AI SDK or underlying fetch
   const msg = e.message?.toLowerCase() || '';
   const status = e.statusCode || e.cause?.statusCode || e.status;
   
   if (status === 401 || msg.includes('401') || msg.includes('unauthorized')) {
      throw new Error("MISSING_API_KEY");
   }
   
   throw e;
};

// --- API Functions ---

async function generateData<T>(prompt: string, schema: z.ZodType<T>): Promise<T> {
  try {
    const openrouter = getClient();
    const { useDefaultAI, model } = useSettingsStore.getState();
    
    // Use default model from environment if enabled, otherwise use user's custom model
    const modelId = useDefaultAI
      ? (import.meta.env.VITE_AI_MODEL || 'google/gemini-2.5-flash')
      : (model || 'google/gemini-2.5-flash');
    
    const { text } = await withTimeout(generateText({
      model: openrouter(modelId),
      prompt: prompt + "\n\nIMPORTANT: Return ONLY valid JSON. No markdown blocks. No explanations.",
    }));

    if (!text) throw new Error("Empty response from Model");

    const jsonStr = cleanJsonOutput(text);
    const json = JSON.parse(jsonStr);
    return schema.parse(json);
  } catch (e: any) {
    // Only log unexpected errors. Auth/timeout errors are expected in some flows and handled by UI.
    const isAuthError = e.message === "MISSING_API_KEY" || 
                        e.status === 401 || 
                        e.message?.includes("401") || 
                        e.message?.toLowerCase().includes("unauthorized");
    const isTimeout = e.message === "REQUEST_TIMEOUT";

    if (!isAuthError && !isTimeout) {
      console.error("LLM Generation Error:", e);
      // console.debug("Raw Error:", e); // Optional: keep quiet for prod
    }

    // Normalize errors to trigger UI handling
    if (e.message !== "MISSING_API_KEY" && e.message !== "REQUEST_TIMEOUT") {
       normalizeError(e);
    }
    throw e;
  }
}

export const fetchBaseInfo = async (word: string): Promise<Partial<WordAnalysis>> => {
  const prompt = getPrompt('baseInfo', { word });
  return generateData(prompt, baseInfoSchema);
};

export const fetchMnemonic = async (word: string): Promise<Partial<WordAnalysis>> => {
  const prompt = getPrompt('mnemonic', { word });
  return generateData(prompt, mnemonicSchema);
};

export const fetchEtymologyAndStory = async (word: string): Promise<Partial<WordAnalysis>> => {
  const prompt = getPrompt('etymology', { word });
  return generateData(prompt, etymologySchema);
};

export const fetchExamples = async (word: string): Promise<Partial<WordAnalysis>> => {
  const prompt = getPrompt('examples', { word });
  return generateData(prompt, examplesSchema);
};

export const fetchRelations = async (word: string): Promise<Partial<WordAnalysis>> => {
  const prompt = getPrompt('relations', { word });
  return generateData(prompt, relationsSchema);
};

export const recommendWords = async (topic?: string): Promise<string[]> => {
  const prompt = getPrompt('recommendation', { topic: topic || "通用场景" });
  const result = await generateData(prompt, recommendationSchema);
  return result.words || [];
};

export const regenerateSection = async (word: string, section: AnalysisSection): Promise<Partial<WordAnalysis>> => {
  let promptKey: keyof Prompts = 'mnemonic';
  let schema: any = mnemonicSchema;
  const extraInstruction = " (请生成与之前不同的内容/Please generate different content from typical results)";

  switch (section) {
    case 'best_mnemonic':
      promptKey = 'mnemonic';
      schema = mnemonicSchema;
      break;
    case 'examples':
      promptKey = 'examples';
      schema = examplesSchema;
      break;
    case 'synonyms':
    case 'confusing_words':
      promptKey = 'relations';
      schema = relationsSchema;
      break;
    case 'origin_story':
    case 'etymology':
      promptKey = 'etymology';
      schema = etymologySchema;
      break;
  }

  const basePrompt = getPrompt(promptKey, { word });
  return generateData(`${basePrompt}${extraInstruction}`, schema);
};

export const chatWithTutorStream = async (history: {role: 'user' | 'model' | 'system', content: string}[], message: string) => {
  try {
    const openrouter = getClient();
    const store = useSettingsStore.getState();
    
    // Use default model from environment if enabled, otherwise use user's custom model
    const modelId = store.useDefaultAI
      ? (import.meta.env.VITE_AI_MODEL || 'google/gemini-2.5-flash')
      : (store.model || 'google/gemini-2.5-flash');
    const systemPrompt = store.prompts.chatSystem;
    
    const systemInstruction = history.find(h => h.role === 'system')?.content || systemPrompt;

    const validMessages = history
      .filter(msg => msg.role !== 'system')
      .map(msg => ({
        role: (msg.role === 'model' ? 'assistant' : 'user') as 'user' | 'assistant',
        content: msg.content
      }));

    const result = await streamText({
      model: openrouter(modelId),
      messages: [
        { role: 'system', content: systemInstruction },
        ...validMessages,
        { role: 'user', content: message }
      ],
    });

    return result.textStream;
  } catch (e: any) {
    if (e.message !== "MISSING_API_KEY") {
       // Log only if it's not a known auth error to avoid console noise
       const isAuthError = e.status === 401 || e.message?.includes('401');
       if (!isAuthError) console.error("Chat Stream Error:", e);
       normalizeError(e);
    }
    throw e;
  }
};

export const checkConnectionAndGetModels = async (): Promise<string[]> => {
  const { apiKey, baseUrl, useDefaultAI } = useSettingsStore.getState();
  
  // Use default AI from environment if enabled
  const key = useDefaultAI
    ? (import.meta.env.VITE_AI_API_KEY || '')
    : (apiKey || '');
  const url = useDefaultAI
    ? 'https://openrouter.ai/api/v1'
    : (baseUrl || 'https://openrouter.ai/api/v1');

  try {
     const response = await fetch(`${url}/models`, {
        headers: key ? { 'Authorization': `Bearer ${key}` } : {}
     });
     
     if (!response.ok) {
        if (response.status === 401) throw new Error("MISSING_API_KEY");
        throw new Error(`Failed to fetch models: ${response.status} ${response.statusText}`);
     }
     
     const data = await response.json();
     
     if (data && Array.isArray(data.data)) {
        return data.data.map((m: any) => m.id).sort();
     }
     
     return [];
  } catch (error) {
    console.error("Model Connection Check Failed:", error);
    return [
        'google/gemini-2.5-flash',
        'google/gemini-2.0-flash-001',
        'google/gemini-2.0-pro-exp-02-05',
        'openai/gpt-4o-mini',
        'anthropic/claude-3.5-sonnet',
        'meta-llama/llama-3.2-3b-instruct:free',
        'deepseek/deepseek-r1:free'
    ];
  }
};