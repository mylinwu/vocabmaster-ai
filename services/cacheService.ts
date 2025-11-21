import { WordAnalysis } from '../types';
import { useSettingsStore } from '../stores/useSettingsStore';

const CACHE_PREFIX = 'vocab_cache_';
const CACHE_INDEX_KEY = 'vocab_cache_index';

interface CacheEntry {
  data: WordAnalysis;
  timestamp: number;
}

export class CacheService {
  // Helper to get storage based on settings
  private static getStorage(): Storage {
    const { enablePersistence } = useSettingsStore.getState();
    return enablePersistence ? localStorage : sessionStorage;
  }

  // Helper to get max cache size based on settings
  private static getMaxSize(): number {
    return useSettingsStore.getState().cacheSize;
  }

  // Get item from cache and update its position in the LRU index
  static get(word: string): WordAnalysis | null {
    const key = `${CACHE_PREFIX}${word.toLowerCase()}`;
    const storage = this.getStorage();
    const stored = storage.getItem(key);
    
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
    const storage = this.getStorage();

    try {
      storage.setItem(key, JSON.stringify(entry));
      this.updateIndex(normalizedWord);
      this.prune();
    } catch (e) {
      console.error("Cache write error (likely quota exceeded)", e);
      // If quota exceeded, try pruning aggressively and retry once
      this.prune(true);
      try {
        storage.setItem(key, JSON.stringify(entry));
        this.updateIndex(normalizedWord);
      } catch (retryError) {
        console.error("Cache write failed after prune", retryError);
      }
    }
  }

  // Clear all cache entries managed by this service
  static clear(): void {
    const storage = this.getStorage();
    const index = this.getIndex();

    index.forEach(word => {
      storage.removeItem(`${CACHE_PREFIX}${word}`);
    });

    storage.removeItem(CACHE_INDEX_KEY);
  }

  // Update the LRU index (list of keys in order of access)
  private static updateIndex(word: string): void {
    const index = this.getIndex();
    const filtered = index.filter(w => w !== word);
    filtered.push(word); // Add to end
    const storage = this.getStorage();
    storage.setItem(CACHE_INDEX_KEY, JSON.stringify(filtered));
  }

  // Get the current index
  private static getIndex(): string[] {
    try {
      const storage = this.getStorage();
      const stored = storage.getItem(CACHE_INDEX_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  // Remove oldest items if cache exceeds limit
  private static prune(aggressive = false): void {
    const index = this.getIndex();
    const maxSize = this.getMaxSize();
    const limit = aggressive ? Math.floor(maxSize / 2) : maxSize;

    if (index.length > limit) {
      const deleteCount = index.length - limit;
      const toDelete = index.slice(0, deleteCount); // Oldest items are at the start
      const toKeep = index.slice(deleteCount);
      const storage = this.getStorage();

      toDelete.forEach(word => {
        storage.removeItem(`${CACHE_PREFIX}${word}`);
      });

      storage.setItem(CACHE_INDEX_KEY, JSON.stringify(toKeep));
    }
  }
}
