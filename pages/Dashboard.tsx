import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Trash2, Play, X, Search, Sparkles, RefreshCw, BookOpen } from 'lucide-react';
import { VirtualWordList } from '../components/VirtualWordList';
import { useWordStore } from '../stores/useWordStore';
import { useUIStore } from '../stores/useUIStore';
import { useStudyStore } from '../stores/useStudyStore';
import { useChatStore } from '../stores/useChatStore';
import * as LLMService from '../services/llmService';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { words, filter, actions: wordActions } = useWordStore();
  const { showImportModal, actions: uiActions } = useUIStore();
  const { actions: studyActions } = useStudyStore();
  const { actions: chatActions } = useChatStore();
  
  const [importText, setImportText] = useState('');
  const [topic, setTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleWordClick = async (word: string, wordId?: string) => {
    uiActions.setSearchQuery(word);
    if (wordId) {
      uiActions.setActiveWordId(wordId);
      // 更新活跃时间
      wordActions.updateActiveTime(wordId);
    }
    navigate('/study');
    // Trigger analysis immediately on click
    studyActions.analyzeWord(word);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // Direct delete without confirmation for single items
    wordActions.deleteWord(id);
  };

  const handleBulkImport = () => {
    if (!importText.trim()) return;
    const count = wordActions.importWords(importText);
    setImportText('');
    setTopic('');
    uiActions.setShowImportModal(false);
    if (count === 0) {
      uiActions.openAlertModal("未添加新单词（均已存在）。", 'info');
    } else {
      uiActions.openAlertModal(`成功添加 ${count} 个新单词！`, 'success');
    }
  };

  const handleGenerateWords = async () => {
    setIsGenerating(true);
    try {
      // If topic is empty, default to random high-frequency words
      const effectiveTopic = topic.trim() || "随机高频英语单词";
      const generatedWords = await LLMService.recommendWords(effectiveTopic);
      const newText = generatedWords.join(', ');
      setImportText(prev => prev ? prev + '\n' + newText : newText);
    } catch (e: any) {
      console.error(e);
      if (e.message === "MISSING_API_KEY") {
         uiActions.setShowApiKeyMissingModal(true);
      } else {
         uiActions.openAlertModal("生成失败，请检查网络连接或模型配置。", 'error');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteAll = () => {
    uiActions.openConfirmModal({
      title: "清空生词本",
      message: "⚠️ 确定要删除所有单词吗？此操作不可恢复。",
      confirmText: "彻底删除",
      variant: 'danger',
      onConfirm: () => {
        wordActions.deleteAllWords();
      }
    });
  };

  const startLearning = () => {
    const nextWord = wordActions.getNextWordToLearn();
    if (nextWord) {
      handleWordClick(nextWord.word, nextWord.id);
    } else {
      uiActions.openAlertModal("太棒了！所有单词都已掌握！", 'success');
    }
  };

  const handleBatchLearn = (ids: string[]) => {
    // 这个函数现在不再需要，因为今日学习按钮改为选择功能
    // 保留以防其他地方需要
    ids.forEach(id => {
      wordActions.updateActiveTime(id);
    });
    uiActions.openAlertModal(`已将 ${ids.length} 个单词标记为今日学习！`, 'success');
  };

  const handleSendToTutor = (words: string[]) => {
    const MAX_WORDS = 20;
    
    if (words.length > MAX_WORDS) {
      // 裁切单词并显示提示
      const truncatedWords = words.slice(0, MAX_WORDS);
      const message = `关于这些单词：${truncatedWords.join(', ')}，请`;
      
      // 先显示toast提示，再导航
      uiActions.openAlertModal(`已选择 ${words.length} 个单词，但只能发送前 ${MAX_WORDS} 个给助教`, 'warning');
      chatActions.setInitialMessage(message);
      navigate('/chat');
    } else {
      const message = `关于这些单词：${words.join(', ')}，请`;
      chatActions.setInitialMessage(message);
      navigate('/chat');
    }
  };

  const learnedCount = words.filter(w => w.isLearned).length;
  const unlearnedCount = words.length - learnedCount;
  const displayWords = wordActions.getDisplayWords();

  const renderImportModal = () => {
    if (!showImportModal) return null;
    return (
      <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-6 backdrop-blur-sm animate-fade-in">
        <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl transform transition-all scale-100">
          <div className="p-5 border-b border-gray-100 flex justify-between items-center">
            <h3 className="text-xl font-bold text-[#111111]">添加单词</h3>
            <button onClick={() => uiActions.setShowImportModal(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors">
              <X size={22} />
            </button>
          </div>
          
          <div className="p-5 space-y-4">
            {/* AI Recommendation Section */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-xl border border-green-100">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={16} className="text-[#07C160]" />
                <span className="text-xs font-bold text-[#07C160] uppercase tracking-wide">AI 智能推荐</span>
              </div>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="输入主题 (如: 雅思, 机场... 为空则随机)" 
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerateWords()}
                  className="flex-1 text-sm px-3 py-2 rounded-lg border border-gray-200 focus:border-[#07C160] focus:ring-2 focus:ring-green-100 outline-none transition-all"
                />
                <button 
                  onClick={handleGenerateWords}
                  disabled={isGenerating}
                  className="bg-[#07C160] text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-[#06AD56] disabled:opacity-60 flex items-center gap-1 min-w-[80px] justify-center shadow-sm transition-all active:scale-95"
                >
                  {isGenerating ? <RefreshCw size={14} className="animate-spin" /> : "生成列表"}
                </button>
              </div>
            </div>

            <div>
                <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">手动输入 / 粘贴</label>
                <textarea 
                    className="w-full h-36 p-4 bg-[#F9F9F9] rounded-xl text-[#111111] text-sm placeholder-gray-400 outline-none resize-none focus:bg-white focus:ring-2 focus:ring-[#07C160] border border-transparent focus:border-transparent transition-all"
                    placeholder="apple, banana, orange..."
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                ></textarea>
                <div className="flex justify-between mt-2">
                    <p className="text-[10px] text-gray-400">支持逗号、换行符分隔。自动去重。</p>
                </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3 p-5 pt-0">
            <button 
              onClick={() => uiActions.setShowImportModal(false)}
              className="py-3 rounded-xl text-gray-600 font-semibold bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
            <button 
              onClick={handleBulkImport}
              disabled={!importText.trim()}
              className="py-3 rounded-xl bg-[#07C160] text-white font-semibold hover:bg-[#06AD56] transition-colors disabled:opacity-50 shadow-md shadow-green-100"
            >
              确认导入
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderHeader = () => (
    <div className="px-4 pt-safe-top pb-2">
      <div className="flex justify-between items-end mb-5 h-14">
          <div>
              <h1 className="text-2xl font-extrabold text-[#111111] tracking-tight">学单词</h1>
              <p className="text-xs text-gray-500 font-medium mt-0.5">每天进步一点点</p>
          </div>
          <div className="flex gap-3 items-center">
             {words.length > 0 && (
                <button onClick={handleDeleteAll} className="text-gray-400 hover:text-red-500 hover:bg-gray-200 p-2 rounded-full transition-all">
                  <Trash2 size={20} strokeWidth={2} />
                </button>
             )}
             <button 
               onClick={() => uiActions.setShowImportModal(true)} 
               className="bg-[#07C160] text-white p-2 rounded-full hover:bg-[#06AD56] shadow-sm transition-all active:scale-90"
             >
               <Upload size={20} strokeWidth={2.5} />
             </button>
          </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                <span className="block text-gray-400 text-xs font-bold uppercase tracking-wider">待学习</span>
            </div>
            <span className="text-3xl font-bold text-[#111111]">{unlearnedCount}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-[#07C160]"></div>
                <span className="block text-gray-400 text-xs font-bold uppercase tracking-wider">已掌握</span>
            </div>
            <span className="text-3xl font-bold text-[#07C160]">{learnedCount}</span>
        </div>
      </div>

      {unlearnedCount > 0 && (
        <button 
          onClick={startLearning}
          className="w-full mb-5 bg-[#07C160] active:bg-[#06AD56] text-white py-3.5 rounded-2xl font-bold text-[16px] shadow-lg shadow-green-200/50 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
        >
          <Play size={20} fill="currentColor" />
          开始学习
        </button>
      )}
    </div>
  );

  const renderStickyHeader = () => (
    <div className="px-4 pb-2 pt-2 bg-[#EDEDED]">
      <div className="p-1 bg-[#E0E0E0] rounded-xl flex">
        {(['all', 'to_learn', 'mastered'] as const).map((f) => (
          <button
            key={f}
            onClick={() => wordActions.setFilter(f)}
            className={`flex-1 py-2 text-[13px] font-semibold rounded-[10px] transition-all duration-200 ${
              filter === f 
                ? 'bg-white text-[#111111] shadow-sm scale-[1.02]' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {f === 'to_learn' ? '待学' : f === 'mastered' ? '已掌握' : '全部'}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="h-screen bg-[#EDEDED] flex flex-col overflow-hidden">
      {renderImportModal()}
      
      <div className="flex-1 relative overflow-hidden">
        {displayWords.length === 0 ? (
          <div className="h-full overflow-y-auto">
             {renderHeader()}
             {renderStickyHeader()}
             <div className="flex flex-col items-center justify-center py-20 text-gray-300">
                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mb-4 animate-pulse">
                   <BookOpen size={40} className="text-gray-400" />
                </div>
                <p className="font-medium text-gray-400">暂无单词</p>
                <p className="text-xs mt-2 text-gray-400">点击右上角 + 号添加</p>
             </div>
          </div>
        ) : (
          <VirtualWordList 
            words={displayWords}
            onWordClick={handleWordClick}
            onToggleLearned={wordActions.toggleLearnedStatus}
            onDelete={handleDelete}
            onBatchLearn={handleBatchLearn}
            onSendToTutor={handleSendToTutor}
            header={renderHeader()}
            stickyHeader={renderStickyHeader()}
            uiActions={uiActions}
          />
        )}
      </div>
    </div>
  );
};