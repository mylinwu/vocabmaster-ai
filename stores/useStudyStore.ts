
import { create } from 'zustand';
import { WordAnalysis, AnalysisSection } from '../types';
import * as LLM from '../services/llmService';
import { CacheService } from '../services/cacheService';
import { useUIStore } from './useUIStore';

interface StudyState {
  currentAnalysis: WordAnalysis | null;
  isAnalyzing: boolean; // True only while fetching the base info
  error: string | null;
  
  // Tracks which specific sections are currently loading
  loadingSections: {
    base?: boolean;
    mnemonic?: boolean;
    etymology?: boolean;
    examples?: boolean;
    relations?: boolean;
    [key: string]: boolean | undefined;
  };

  actions: {
    analyzeWord: (word: string) => Promise<WordAnalysis | null>;
    regenerateSpecificSection: (section: AnalysisSection) => Promise<void>;
    clearAnalysis: () => void;
  }
}

export const useStudyStore = create<StudyState>((set, get) => ({
  currentAnalysis: null,
  isAnalyzing: false,
  error: null,
  loadingSections: {},

  actions: {
    analyzeWord: async (word) => {
      if (!word.trim()) return null;
      const cleanWord = word.trim();

      // Check Cache first (Full object)
      const cachedData = CacheService.get(cleanWord);
      if (cachedData) {
        set({ 
          currentAnalysis: cachedData, 
          isAnalyzing: false, 
          loadingSections: {} 
        });
        return cachedData;
      }

      // Start Fresh
      set({ 
        currentAnalysis: null, 
        isAnalyzing: true, 
        error: null,
        loadingSections: { 
          base: true, 
          mnemonic: true, 
          etymology: true, 
          examples: true, 
          relations: true 
        }
      });

      try {
        // 1. Fetch Base Info (Blocking for UI structure)
        const baseInfo = await LLM.fetchBaseInfo(cleanWord);
        
        // Initialize partial analysis
        const partialAnalysis: WordAnalysis = {
          ...(baseInfo as WordAnalysis),
        };

        set({ 
          currentAnalysis: partialAnalysis, 
          isAnalyzing: false, // Base content ready
          loadingSections: { ...get().loadingSections, base: false } 
        });

        // 2. Trigger Concurrent Fetches for other sections
        const updateState = (data: Partial<WordAnalysis>, key: string) => {
          const current = get().currentAnalysis;
          if (current && current.word.toLowerCase() === cleanWord.toLowerCase()) {
            const updated = { ...current, ...data };
            set(state => ({
              currentAnalysis: updated,
              loadingSections: { ...state.loadingSections, [key]: false }
            }));
            
            // If all done, update cache
            const s = get().loadingSections;
            if (!s.mnemonic && !s.etymology && !s.examples && !s.relations) {
               CacheService.set(cleanWord, updated);
            }
          }
        };

        // Fire off promises
        LLM.fetchMnemonic(cleanWord)
          .then(data => updateState(data, 'mnemonic'))
          .catch(e => console.warn("Mnemonic failed", e));

        LLM.fetchEtymologyAndStory(cleanWord)
          .then(data => updateState(data, 'etymology'))
          .catch(e => console.warn("Etymology failed", e));

        LLM.fetchExamples(cleanWord)
          .then(data => updateState(data, 'examples'))
          .catch(e => console.warn("Examples failed", e));

        LLM.fetchRelations(cleanWord)
          .then(data => updateState(data, 'relations'))
          .catch(e => console.warn("Relations failed", e));

        return partialAnalysis;
      } catch (err: any) {
        console.error(err);
        if (err.message === "MISSING_API_KEY") {
           useUIStore.getState().actions.setShowApiKeyMissingModal(true);
           set({ 
             isAnalyzing: false,
             loadingSections: {},
             error: null // Don't show inline error if we show modal
           });
           return null;
        }

        let msg = "无法分析单词，请检查网络连接。";
        if (err.message === "REQUEST_TIMEOUT") {
           msg = "请求超时（超过10秒），请点击刷新重试。";
        } else if (err.message?.includes("401") || err.message?.includes("403")) {
           msg = "API Key 无效或过期，请检查设置。";
        }
        set({ 
          error: msg, 
          isAnalyzing: false,
          loadingSections: {}
        });
        return null;
      }
    },

    regenerateSpecificSection: async (section) => {
      const { currentAnalysis } = get();
      if (!currentAnalysis) return;

      const loadingKeyMap: Record<string, string> = {
        'best_mnemonic': 'mnemonic',
        'origin_story': 'etymology',
        'etymology': 'etymology',
        'examples': 'examples',
        'synonyms': 'relations',
        'confusing_words': 'relations'
      };
      const loadingKey = loadingKeyMap[section] || section;

      set((state) => ({ 
        loadingSections: { ...state.loadingSections, [loadingKey]: true } 
      }));

      try {
        const updatedPart = await LLM.regenerateSection(currentAnalysis.word, section);
        const newAnalysis = { ...currentAnalysis, ...updatedPart };
        
        set({ currentAnalysis: newAnalysis });
        CacheService.set(currentAnalysis.word, newAnalysis);
      } catch (e: any) {
        console.error(e);
        if (e.message === "MISSING_API_KEY") {
           useUIStore.getState().actions.setShowApiKeyMissingModal(true);
        }
      } finally {
        set((state) => ({ 
          loadingSections: { ...state.loadingSections, [loadingKey]: false } 
        }));
      }
    },

    clearAnalysis: () => {
      set({ currentAnalysis: null, error: null, isAnalyzing: false, loadingSections: {} });
    }
  }
}));