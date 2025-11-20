import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, CheckCircle, ArrowRight, Plus, RotateCcw, BookOpen } from 'lucide-react';
import { Loader } from '../components/Loader';
import { WordAnalysisCard } from '../components/WordAnalysisCard';
import { useUIStore } from '../stores/useUIStore';
import { useStudyStore } from '../stores/useStudyStore';
import { useWordStore } from '../stores/useWordStore';
import { useChatStore } from '../stores/useChatStore';

export const WordStudy: React.FC = () => {
  const navigate = useNavigate();
  const { searchQuery, activeWordId, actions: uiActions } = useUIStore();
  const { currentAnalysis, isAnalyzing, error, loadingSections, actions: studyActions } = useStudyStore();
  const { words, actions: wordActions } = useWordStore();
  const { actions: chatActions } = useChatStore();

  const activeRecord = words.find(w => w.id === activeWordId);
  const isMastered = activeRecord?.isLearned;

  const handleSearch = async (term: string) => {
    if (!term.trim()) return;
    
    // Simple check for English word: allows letters, hyphens, and spaces
    const isEnglishWord = /^[a-zA-Z\-\s]+$/.test(term.trim());

    const analysis = await studyActions.analyzeWord(term);
    if (analysis) {
      if (isEnglishWord) {
        const record = wordActions.addWord(term);
        uiActions.setActiveWordId(record.id);
        // 更新活跃时间
        wordActions.updateActiveTime(record.id);
      } else {
        // If not English word, do not add to word book and hide bottom actions
        uiActions.setActiveWordId(null);
      }
    }
  };

  const handleNextWord = () => {
    const nextWord = wordActions.getNextWordToLearn(activeWordId);
    if (nextWord) {
      uiActions.setSearchQuery(nextWord.word);
      uiActions.setActiveWordId(nextWord.id);
      studyActions.analyzeWord(nextWord.word);
    } else {
      uiActions.openAlertModal("恭喜！所有单词已掌握！", 'success');
      navigate('/');
    }
  };

  const handleMarkLearnedAndNext = () => {
    if (activeWordId) {
      wordActions.toggleLearnedStatus(activeWordId);
      setTimeout(() => {
        handleNextWord();
      }, 200);
    }
  };

  const handleChatWithWord = (word: string) => {
    chatActions.setInitialMessage(`关于 ${word} 我想问： \n`);
    navigate('/chat');
  };

  return (
    <div className="min-h-screen bg-[#EDEDED] pb-14">
      {/* Search Header */}
      <div className="sticky top-0 bg-[#EDEDED] z-40 px-4 py-2">
        <div className="flex gap-3">
          <div className="relative flex-1">
             <div className="absolute left-0 top-0 bottom-0 w-10 flex items-center justify-center text-gray-400">
               <Search size={18} />
             </div>
             <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => uiActions.setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(searchQuery)}
              placeholder="搜索单词..."
              className="w-full pl-10 pr-4 py-2 bg-white rounded-lg outline-none text-[#111111] font-sans text-[16px] shadow-sm"
            />
          </div>
          <button 
            onClick={() => handleSearch(searchQuery)}
            disabled={isAnalyzing || !searchQuery}
            className="bg-[#07C160] text-white px-4 py-2 rounded-lg font-medium active:bg-[#06AD56] disabled:opacity-50 transition-colors text-sm"
          >
            搜索
          </button>
        </div>
      </div>

      <div className="px-4 mt-2 max-w-3xl mx-auto">
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-4 text-sm text-center">
            {error}
          </div>
        )}

        {isAnalyzing ? (
          <div className="mt-20">
             <Loader text="分析中..." />
          </div>
        ) : currentAnalysis ? (
          <>
            <WordAnalysisCard 
              analysis={currentAnalysis} 
              loadingSections={loadingSections}
              onRegenerateSection={studyActions.regenerateSpecificSection}
              onWordClick={(w) => {
                 uiActions.setSearchQuery(w);
                 handleSearch(w);
              }}
              onChat={handleChatWithWord}
              hideDetails={!/^[a-zA-Z\-\s]+$/.test(currentAnalysis.word)}
            />
            
            {/* Bottom Actions */}
            {activeWordId && (
              <div className="fixed bottom-[4.5rem] left-0 w-full px-4 z-30">
                 <div className="max-w-3xl mx-auto flex gap-3">
                    {isMastered ? (
                       <button 
                          onClick={() => wordActions.toggleLearnedStatus(activeWordId)}
                          className="flex-1 bg-white text-[#111111] py-3 rounded-xl font-semibold shadow-sm active:bg-gray-100 transition-all flex items-center justify-center gap-2 text-[15px]"
                        >
                          <RotateCcw size={18} />
                          再复习
                        </button>
                    ) : (
                        <button 
                          onClick={handleMarkLearnedAndNext}
                          className="flex-1 bg-[#07C160] text-white py-3 rounded-xl font-semibold shadow-sm active:bg-[#06AD56] transition-all flex items-center justify-center gap-2 text-[15px]"
                        >
                          <CheckCircle size={18} />
                          掌握 & 下一个
                        </button>
                    )}
                    <button 
                      onClick={handleNextWord}
                      className="flex-1 bg-white text-[#111111] py-3 rounded-xl font-semibold shadow-sm active:bg-gray-100 transition-all flex items-center justify-center gap-2 text-[15px]"
                    >
                      下一个
                      <ArrowRight size={18} />
                    </button>
                 </div>
              </div>
            )}
          </>
        ) : (
          <div className="mt-32 text-center opacity-40">
             <div className="w-20 h-20 bg-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
               <BookOpen size={32} className="text-gray-400" />
             </div>
             <p className="text-gray-500 font-medium">输入单词开始学习</p>
          </div>
        )}
      </div>
    </div>
  );
};