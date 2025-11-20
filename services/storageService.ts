
import { WordRecord } from '../types';

const STORAGE_KEY = 'vocabmaster_words';

export const getWords = (): WordRecord[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to load words", e);
    return [];
  }
};

export const saveWord = (word: string): WordRecord => {
  const words = getWords();
  const cleanWord = word.trim().toLowerCase();
  
  const existing = words.find(w => w.word.toLowerCase() === cleanWord);
  if (existing) return existing;

  const newRecord: WordRecord = {
    id: crypto.randomUUID(),
    word: cleanWord,
    addedAt: Date.now(),
    isLearned: false
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify([newRecord, ...words]));
  return newRecord;
};

export const bulkImportWords = (text: string): number => {
  const words = getWords();
  const existingSet = new Set(words.map(w => w.word.toLowerCase()));
  
  // Split by newlines, commas, or semicolons
  const rawWords = text.split(/[\n,;]+/).map(w => w.trim().toLowerCase()).filter(w => w.length > 0);
  
  let count = 0;
  const newRecords: WordRecord[] = [];

  for (const word of rawWords) {
    if (!existingSet.has(word)) {
      newRecords.push({
        id: crypto.randomUUID(),
        word: word,
        addedAt: Date.now(),
        isLearned: false
      });
      existingSet.add(word);
      count++;
    }
  }

  if (count > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...newRecords, ...words]));
  }
  
  return count;
};

export const toggleLearnedStatus = (id: string): WordRecord[] => {
  const words = getWords();
  const updated = words.map(w => 
    w.id === id ? { ...w, isLearned: !w.isLearned } : w
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
};

export const deleteWord = (id: string): WordRecord[] => {
  const words = getWords();
  const updated = words.filter(w => w.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
};

export const deleteAllWords = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

export const updateWordActiveTime = (id: string): WordRecord[] => {
  const words = getWords();
  const updated = words.map(w => 
    w.id === id ? { ...w, activeAt: Date.now() } : w
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
};

export const getWordsActiveSince = (timestamp: number): WordRecord[] => {
  const words = getWords();
  return words.filter(w => w.activeAt && w.activeAt >= timestamp);
};

export const getTodayActiveWords = (): WordRecord[] => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return getWordsActiveSince(today.getTime());
};
