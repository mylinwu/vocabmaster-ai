import { create } from 'zustand';
import { WordRecord } from '../types';
import * as StorageService from '../services/storageService';

type FilterType = 'all' | 'to_learn' | 'mastered';

interface WordState {
  words: WordRecord[];
  filter: FilterType;
  
  actions: {
    loadWords: () => void;
    addWord: (word: string) => WordRecord;
    deleteWord: (id: string) => void;
    deleteAllWords: () => void;
    toggleLearnedStatus: (id: string) => void;
    importWords: (text: string) => number;
    setFilter: (filter: FilterType) => void;
    getDisplayWords: () => WordRecord[];
    getNextWordToLearn: (currentWordId?: string | null) => WordRecord | null;
    updateActiveTime: (id: string) => void;
    getTodayActiveWords: () => WordRecord[];
  }
}

export const useWordStore = create<WordState>((set, get) => ({
  words: [],
  filter: 'all',

  actions: {
    loadWords: () => {
      set({ words: StorageService.getWords() });
    },

    addWord: (wordText) => {
      const newRecord = StorageService.saveWord(wordText);
      set({ words: StorageService.getWords() });
      return newRecord;
    },

    deleteWord: (id) => {
      set({ words: StorageService.deleteWord(id) });
    },

    deleteAllWords: () => {
      StorageService.deleteAllWords();
      set({ words: [] });
    },

    toggleLearnedStatus: (id) => {
      set({ words: StorageService.toggleLearnedStatus(id) });
    },

    importWords: (text) => {
      const count = StorageService.bulkImportWords(text);
      set({ words: StorageService.getWords() });
      return count;
    },

    setFilter: (filter) => {
      set({ filter });
    },

    getDisplayWords: () => {
      const { words, filter } = get();
      const filtered = words.filter(w => {
        if (filter === 'to_learn') return !w.isLearned;
        if (filter === 'mastered') return w.isLearned;
        return true;
      });
      // Return copy reversed (newest first)
      return [...filtered].reverse();
    },

    getNextWordToLearn: (currentWordId) => {
      const { words } = get();
      const unlearned = words.filter(w => !w.isLearned);
      
      if (unlearned.length === 0) return null;

      // If specific current ID provided, find next in list
      if (currentWordId) {
        const currentIndex = unlearned.findIndex(w => w.id === currentWordId);
        if (currentIndex !== -1 && currentIndex < unlearned.length - 1) {
          return unlearned[currentIndex + 1];
        }
        // If at end or not found, loop back to start
        return unlearned[0];
      }
      
      return unlearned[0];
    },

    updateActiveTime: (id) => {
      set({ words: StorageService.updateWordActiveTime(id) });
    },

    getTodayActiveWords: () => {
      return StorageService.getTodayActiveWords();
    }
  }
}));