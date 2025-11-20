import React, { useState, useEffect } from 'react';
import { WordAnalysis, AnalysisSection } from '../types';
import { BookOpen, Lightbulb, Share2, Layers, History, MessageCircle, AlertCircle, RefreshCw, Volume2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface Props {
  analysis: WordAnalysis | null;
  loadingSections: Record<string, boolean>;
  onRegenerateSection: (section: AnalysisSection) => void;
  onWordClick: (word: string) => void;
  onChat: (word: string) => void;
  hideDetails?: boolean;
}

// --- Sub-components ---

const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={`bg-gray-100 rounded animate-pulse ${className}`}></div>
);

const SectionCard: React.FC<{
  icon: any;
  title: string;
  isLoading: boolean;
  children: React.ReactNode;
  onRegenerate?: () => void;
  className?: string;
  isEmpty?: boolean;
}> = ({ icon: Icon, title, isLoading, children, onRegenerate, className = "", isEmpty }) => {
  // If it's not loading and has no content, don't render anything to keep UI clean
  if (!isLoading && isEmpty) return null;

  return (
    <div className={`bg-white rounded-2xl p-5 shadow-sm border border-gray-50 ${className} transition-all duration-300`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3 relative z-20">
        <h3 className="flex items-center text-[#111111] font-bold text-[15px]">
          <div className="p-1.5 bg-gray-100 rounded-md mr-2.5 text-gray-600">
             <Icon size={16} />
          </div>
          {title}
        </h3>
        {onRegenerate && !isLoading && (
          <button 
            onClick={(e) => { e.stopPropagation(); onRegenerate(); }}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-300 hover:text-[#07C160] transition-colors"
            title="重新生成"
          >
            <RefreshCw size={14} />
          </button>
        )}
        {isLoading && <RefreshCw size={14} className="animate-spin text-[#07C160]" />}
      </div>
      
      <div className="min-h-[40px] relative z-10">
        {isLoading ? (
           <div className="space-y-3 py-2">
             <Skeleton className="h-3 w-full" />
             <Skeleton className="h-3 w-[90%]" />
             <Skeleton className="h-3 w-[60%]" />
           </div>
        ) : (
          <div className="animate-fade-in">
            {children}
          </div>
        )}
      </div>
    </div>
  );
};

export const WordAnalysisCard: React.FC<Props> = ({ 
  analysis, 
  loadingSections, 
  onRegenerateSection,
  onWordClick,
  onChat,
  hideDetails = false
}) => {
  const [hasSpeechSupport, setHasSpeechSupport] = useState(false);

  useEffect(() => {
    setHasSpeechSupport('speechSynthesis' in window);
  }, []);

  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!analysis?.word) return;
    
    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(analysis.word);
      utterance.lang = 'en-US'; // Force US English for American pronunciation
      utterance.rate = 0.9; // Slightly slower for clarity
      
      // Try to find a specific US voice if available
      const voices = window.speechSynthesis.getVoices();
      const usVoice = voices.find(v => v.lang === 'en-US' && !v.name.includes('Google')); // Prefer system voices usually
      if (usVoice) utterance.voice = usVoice;

      window.speechSynthesis.speak(utterance);
    }
  };

  if (!analysis) return null;

  // Derived Loading States
  const loadingMnemonic = !!loadingSections.mnemonic;
  const loadingEtymology = !!loadingSections.etymology;
  const loadingExamples = !!loadingSections.examples;
  const loadingRelations = !!loadingSections.relations;

  // Clean phonetic: remove existing slashes to ensure consistent formatting
  const cleanPhonetic = analysis.phonetic ? analysis.phonetic.replace(/^\/+|\/+$/g, '') : '';

  return (
    <div className="space-y-4 pb-20 animate-fade-in">
      
      {/* Header Card (Base Info) */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-50 relative overflow-hidden">
         {/* Background Decoration */}
         <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-green-50 rounded-full opacity-50 pointer-events-none"></div>

        <div className="flex justify-between items-start relative z-10">
          <div>
            <h1 className="text-4xl font-extrabold text-[#111111] tracking-tight">{analysis.word}</h1>
            
            <div className="flex items-center gap-3 mt-2">
                <p className="text-gray-500 text-lg font-serif italic opacity-80">
                    /{cleanPhonetic}/
                </p>
                {hasSpeechSupport && (
                    <button 
                        onClick={playAudio}
                        className="p-1.5 text-[#07C160] bg-green-50 hover:bg-green-100 rounded-full transition-all active:scale-95"
                        title="朗读 (美式)"
                    >
                        <Volume2 size={18} />
                    </button>
                )}
            </div>
          </div>
          <button 
              onClick={() => onChat(analysis.word)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#F2F2F2] text-[#07C160] rounded-full text-xs font-bold hover:bg-[#E5E5E5] transition-colors shadow-sm"
            >
              <MessageCircle size={16} className="fill-current" />
              AI 助教
            </button>
        </div>
        
        <div className="flex gap-2 flex-wrap mt-4 relative z-10">
            {analysis.tags?.map((tag, i) => (
            <span key={i} className="px-2.5 py-1 bg-gray-100 text-gray-500 text-xs font-medium rounded-md border border-gray-200">
                {tag}
            </span>
            ))}
        </div>

        <div className="mt-5 pt-5 border-t border-gray-100 relative z-10">
          <p className="text-xl font-bold text-[#111111] mb-2">{analysis.definition_cn}</p>
          <p className="text-gray-500 text-sm leading-relaxed">{analysis.definition_en}</p>
        </div>
      </div>

      {!hideDetails && (
        <>
          {/* Mnemonic Card */}
          <SectionCard 
            icon={Lightbulb} 
            title="记忆锦囊" 
            isLoading={loadingMnemonic}
            onRegenerate={() => onRegenerateSection('best_mnemonic')}
            className="relative overflow-hidden bg-amber-50/30 border-amber-100"
            isEmpty={!analysis.best_mnemonic}
          >
             <div className="relative z-10 text-[#111111] text-[16px] leading-relaxed font-medium">
                <ReactMarkdown 
                  components={{
                    strong: ({node, ...props}) => <span className="text-amber-600 font-bold" {...props} />
                  }}
                >
                  {analysis.best_mnemonic}
                </ReactMarkdown>
             </div>
          </SectionCard>

          {/* Etymology & Story */}
          <SectionCard
            icon={Layers}
            title="词源与故事"
            isLoading={loadingEtymology}
            onRegenerate={() => onRegenerateSection('etymology')}
            isEmpty={(!analysis.etymology || analysis.etymology.length === 0) && !analysis.origin_story}
          >
             <div className="space-y-5">
                {analysis.etymology && analysis.etymology.length > 0 && (
                  <div className="grid grid-cols-1 gap-3">
                    {analysis.etymology.map((part, idx) => (
                      <div key={idx} className="flex items-start bg-gray-50 p-2 rounded-lg">
                        <span className="font-mono font-bold text-[#07C160] text-sm mr-3 min-w-[60px]">{part.root}</span>
                        <span className="text-gray-700 text-sm leading-snug">{part.meaning}</span>
                      </div>
                    ))}
                  </div>
                )}
                
                {analysis.origin_story && (
                   <div className="bg-blue-50/50 p-3.5 rounded-xl border border-blue-50">
                       <div className="flex items-center gap-2 mb-2 text-blue-400 text-xs uppercase font-bold tracking-wider">
                          <History size={12} /> 
                          <span>单词故事</span>
                       </div>
                       <div className="text-gray-800 text-[14px] leading-relaxed text-justify">
                        <ReactMarkdown
                           components={{
                            strong: ({node, ...props}) => <span className="text-blue-600 font-bold" {...props} />
                          }}
                        >
                          {analysis.origin_story}
                        </ReactMarkdown>
                       </div>
                   </div>
                )}
             </div>
          </SectionCard>

          {/* Examples */}
          <SectionCard
            icon={BookOpen}
            title="双语例句"
            isLoading={loadingExamples}
            onRegenerate={() => onRegenerateSection('examples')}
            isEmpty={!analysis.examples || analysis.examples.length === 0}
          >
            <ul className="space-y-4">
              {analysis.examples?.map((ex, idx) => (
                <li key={idx} className="relative pl-4 border-l-[3px] border-[#07C160]/20 py-1">
                  <p className="text-[#111111] text-[15px] leading-snug mb-1.5 font-medium">
                    {ex.en}
                  </p>
                  <p className="text-gray-500 text-sm">{ex.cn}</p>
                </li>
              ))}
            </ul>
          </SectionCard>

          {/* Related Words (Synonyms & Confusing) */}
          <SectionCard
            icon={Share2}
            title="关联词汇"
            isLoading={loadingRelations}
            onRegenerate={() => onRegenerateSection('synonyms')}
            isEmpty={(!analysis.synonyms?.length && !analysis.confusing_words?.length)}
          >
              <div className="space-y-5">
                 {/* Synonyms */}
                 {analysis.synonyms && analysis.synonyms.length > 0 && (
                   <div>
                      <h4 className="text-xs font-bold text-gray-400 mb-2">同义/近义</h4>
                      <div className="flex flex-wrap gap-2">
                          {analysis.synonyms.map(syn => (
                            <button 
                              key={syn} 
                              onClick={() => onWordClick(syn)}
                              className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 hover:text-[#07C160] transition-colors"
                            >
                              {syn}
                            </button>
                          ))}
                      </div>
                   </div>
                 )}

                 {/* Confusing Words */}
                 {analysis.confusing_words && analysis.confusing_words.length > 0 && (
                    <div className="pt-3 border-t border-gray-100">
                       <h4 className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-3 flex items-center gap-1">
                          <AlertCircle size={12} /> 易混淆
                       </h4>
                       <div className="space-y-3">
                          {analysis.confusing_words.map((item, idx) => (
                            <div key={idx} className="text-sm bg-orange-50/50 p-3 rounded-xl border border-orange-100/50">
                              <div className="flex items-baseline mb-1">
                                  <span 
                                      className="font-bold text-[#111111] text-[15px] mr-2 cursor-pointer hover:text-[#07C160] transition-colors underline decoration-gray-300 decoration-2 underline-offset-2"
                                      onClick={() => onWordClick(item.word)}
                                  >
                                      {item.word}
                                  </span>
                              </div>
                              <span className="text-gray-600 leading-snug block">{item.distinction}</span>
                            </div>
                          ))}
                       </div>
                    </div>
                 )}
              </div>
          </SectionCard>
        </>
      )}

    </div>
  );
};