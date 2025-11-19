
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { defaultPrompts } from '../defaultPrompts';

export interface Prompts {
  baseInfo: string;
  mnemonic: string;
  etymology: string;
  examples: string;
  relations: string;
  recommendation: string;
  chatSystem: string;
}

interface SettingsState {
  apiKey: string;
  baseUrl: string;
  model: string;
  useDefaultAI: boolean; // Toggle between default AI (from env) and custom API
  prompts: Prompts;
  
  actions: {
    setApiKey: (key: string) => void;
    setBaseUrl: (url: string) => void;
    setModel: (model: string) => void;
    setUseDefaultAI: (use: boolean) => void;
    updatePrompt: (key: keyof Prompts, value: string) => void;
    resetPrompts: () => void;
  }
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiKey: '', // User needs to set this
      baseUrl: 'https://openrouter.ai/api/v1',
      model: 'google/gemini-2.5-flash', // Default OpenRouter model ID
      useDefaultAI: false, // Default to custom API configuration
      prompts: { ...defaultPrompts },

      actions: {
        setApiKey: (key) => set({ apiKey: key }),
        setBaseUrl: (url) => set({ baseUrl: url }),
        setModel: (model) => set({ model }),
        setUseDefaultAI: (use) => set({ useDefaultAI: use }),
        updatePrompt: (key, value) => set((state) => ({
          prompts: { ...state.prompts, [key]: value }
        })),
        resetPrompts: () => set({ prompts: { ...defaultPrompts } }),
      }
    }),
    {
      name: 'vocabmaster_settings',
      partialize: (state) => ({ 
        apiKey: state.apiKey, 
        baseUrl: state.baseUrl, 
        model: state.model,
        useDefaultAI: state.useDefaultAI,
        prompts: state.prompts
      }),
    }
  )
);
