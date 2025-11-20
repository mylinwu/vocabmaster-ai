
export interface WordRecord {
  id: string;
  word: string;
  addedAt: number;
  isLearned: boolean;
  lastReview?: number;
  activeAt?: number; // 最后一次进入学习界面的时间
}

export interface EtymologyPart {
  root: string;
  meaning: string;
}

export interface WordAnalysis {
  word: string;
  phonetic: string;
  definition_cn: string;
  definition_en: string;
  tags: string[];
  
  // Optional fields that load asynchronously
  etymology?: EtymologyPart[];
  origin_story?: string; 
  best_mnemonic?: string;
  examples?: { en: string; cn: string }[];
  synonyms?: string[];
  confusing_words?: { word: string; distinction: string }[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export type AnalysisSection = 'best_mnemonic' | 'etymology' | 'origin_story' | 'examples' | 'synonyms' | 'confusing_words';