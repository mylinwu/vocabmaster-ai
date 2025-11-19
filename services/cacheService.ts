import { WordAnalysis } from '../types';

const CACHE_PREFIX = 'vocab_cache_';
const CACHE_INDEX_KEY = 'vocab_cache_index';
const MAX_CACHE_SIZE = 50; // Maximum number of words to keep in cache

interface CacheEntry {
  data: WordAnalysis;
  timestamp: number;
}

export class CacheService {
  // Get item from cache and update its position in the LRU index
  static get(word: string): WordAnalysis | null {
    const key = `${CACHE_PREFIX}${word.toLowerCase()}`;
    const stored = sessionStorage.getItem(key);
    
    if (!stored) return null;

    try {
      const entry: CacheEntry = JSON.parse(stored);
      this.updateIndex(word.toLowerCase()); // Move to end (most recently used)
      return entry.data;
    } catch (e) {
      console.error("Cache parse error", e);
      return null;
    }
  }

  // Save item to cache and manage capacity
  static set(word: string, data: WordAnalysis): void {
    const normalizedWord = word.toLowerCase();
    const key = `${CACHE_PREFIX}${normalizedWord}`;
    const entry: CacheEntry = {
      data,
      timestamp: Date.now()
    };

    try {
      sessionStorage.setItem(key, JSON.stringify(entry));
      this.updateIndex(normalizedWord);
      this.prune();
    } catch (e) {
      console.error("Cache write error (likely quota exceeded)", e);
      // If quota exceeded, try pruning aggressively and retry once
      this.prune(true);
      try {
        sessionStorage.setItem(key, JSON.stringify(entry));
        this.updateIndex(normalizedWord);
      } catch (retryError) {
        console.error("Cache write failed after prune", retryError);
      }
    }
  }

  // Update the LRU index (list of keys in order of access)
  private static updateIndex(word: string): void {
    const index = this.getIndex();
    const filtered = index.filter(w => w !== word);
    filtered.push(word); // Add to end
    sessionStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(filtered));
  }

  // Get the current index
  private static getIndex(): string[] {
    try {
      const stored = sessionStorage.getItem(CACHE_INDEX_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  // Remove oldest items if cache exceeds limit
  private static prune(aggressive = false): void {
    const index = this.getIndex();
    const limit = aggressive ? Math.floor(MAX_CACHE_SIZE / 2) : MAX_CACHE_SIZE;

    if (index.length > limit) {
      const deleteCount = index.length - limit;
      const toDelete = index.slice(0, deleteCount); // Oldest items are at the start
      const toKeep = index.slice(deleteCount);

      toDelete.forEach(word => {
        sessionStorage.removeItem(`${CACHE_PREFIX}${word}`);
      });

      sessionStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(toKeep));
    }
  }
}
