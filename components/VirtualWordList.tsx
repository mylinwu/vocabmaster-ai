import React, { useRef, useState } from 'react';
import { WordRecord } from '../types';
import { CheckCircle, Trash2, ChevronRight, RotateCcw, Check, MessageCircle, Copy } from 'lucide-react';

interface Props {
  words: WordRecord[];
  onWordClick: (word: string, wordId?: string) => void;
  onToggleLearned: (id: string) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onBatchLearn?: (ids: string[]) => void;
  onSendToTutor?: (words: string[]) => void;
  header?: React.ReactNode;
  stickyHeader?: React.ReactNode;
  uiActions?: any;
}

const ITEM_HEIGHT = 72; // Height of each word item card + margin
const OVERSCAN = 5; 

export const VirtualWordList: React.FC<Props> = ({ words, onWordClick, onToggleLearned, onDelete, onBatchLearn, onSendToTutor, header, stickyHeader, uiActions }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Update header height when it changes
  React.useLayoutEffect(() => {
    if (headerRef.current) {
      setHeaderHeight(headerRef.current.offsetHeight);
    }
  }, [header]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  const totalListHeight = words.length * ITEM_HEIGHT;
  
  const containerHeight = containerRef.current?.clientHeight || 600;
  
  // Adjust start index calculation to account for header height
  // We effectively shift the "virtual" scroll position by subtracting headerHeight
  const effectiveScrollTop = Math.max(0, scrollTop - headerHeight);
  
  const startIndex = Math.max(0, Math.floor(effectiveScrollTop / ITEM_HEIGHT) - OVERSCAN);
  const endIndex = Math.min(
    words.length,
    Math.ceil((effectiveScrollTop + containerHeight) / ITEM_HEIGHT) + OVERSCAN
  );

  const visibleWords = words.slice(startIndex, endIndex);
  const paddingTop = startIndex * ITEM_HEIGHT;
  
  const handleToggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };
  
  const handleSelectAll = () => {
    if (selectedIds.size === words.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(words.map(w => w.id)));
    }
  };
  
  const handleBatchLearn = () => {
    if (onBatchLearn && selectedIds.size > 0) {
      onBatchLearn(Array.from(selectedIds));
      setSelectedIds(new Set());
    }
  };
  
  const handleSelectTodayWords = () => {
    // 获取今日学习过的单词ID
    const todayWordIds = words
      .filter(word => {
        if (!word.activeAt) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return word.activeAt >= today.getTime();
      })
      .map(word => word.id);
    
    setSelectedIds(new Set(todayWordIds));
  };
  
  // 计算今日学习过的单词数量
  const todayWordsCount = words.filter(word => {
    if (!word.activeAt) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return word.activeAt >= today.getTime();
  }).length;
  
  const handleSendToTutor = () => {
    if (onSendToTutor && selectedIds.size > 0) {
      const selectedWords = words.filter(w => selectedIds.has(w.id)).map(w => w.word);
      onSendToTutor(selectedWords);
      setSelectedIds(new Set());
    }
  };
  
  const handleCopyToClipboard = async () => {
    if (selectedIds.size === 0) return;
    
    const selectedWords = words.filter(w => selectedIds.has(w.id)).map(w => w.word);
    const textToCopy = selectedWords.join(', ');
    
    try {
      await navigator.clipboard.writeText(textToCopy);
      // 添加用户反馈
      if (uiActions) {
        uiActions.openAlertModal(`已复制 ${selectedWords.length} 个单词到剪切板`, 'success');
      }
    } catch (err) {
      console.error('复制失败:', err);
      // 添加错误反馈
      if (uiActions) {
        uiActions.openAlertModal('复制失败，请重试', 'error');
      }
    }
  };
  
  // 检查是否支持剪切板API
  const isClipboardSupported = typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function';
  
  return (
    <div 
      ref={containerRef}
      onScroll={handleScroll}
      className={`overflow-y-auto w-full h-full no-scrollbar relative ${selectedIds.size > 0 ? 'pb-28' : 'pb-14'}`}
    >
      <div ref={headerRef}>
        {header}
      </div>
      
      <div className="sticky top-0 z-10 bg-[#EDEDED]">
        {stickyHeader}
      </div>

      <div style={{ height: totalListHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${paddingTop}px)` }}>
          {visibleWords.map((word) => (
            <div 
              key={word.id}
              onClick={() => onWordClick(word.word, word.id)}
              className="group bg-white mb-3 rounded-xl active:bg-gray-50 transition-colors cursor-pointer flex items-center justify-between px-4 h-[60px] mx-4" 
            >
              <div className="flex items-center gap-3 overflow-hidden">
                 <button 
                  onClick={(e) => handleToggleSelect(word.id, e)}
                  className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all flex-shrink-0 ${selectedIds.has(word.id) ? 'bg-[#07C160] border-[#07C160]' : 'border-gray-300 hover:border-[#07C160]'}`}
                 >
                   {selectedIds.has(word.id) && <Check size={16} className="text-white stroke-[3]" />}
                 </button>
                 <div className="flex flex-col overflow-hidden">
                    <span className={`text-[17px] font-medium truncate ${word.isLearned ? 'text-gray-400' : 'text-[#111111]'}`}>
                      {word.word}
                    </span>
                 </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                {word.isLearned ? (
                  <button 
                    onClick={(e) => { e.stopPropagation(); onToggleLearned(word.id); }}
                    className="text-gray-300 hover:text-amber-500 transition-colors"
                    title="Review Again"
                  >
                    <RotateCcw size={20} strokeWidth={1.5} />
                  </button>
                ) : (
                  <button 
                    onClick={(e) => { e.stopPropagation(); onToggleLearned(word.id); }}
                    className="text-gray-300 hover:text-[#07C160] transition-colors"
                    title="Mark as Mastered"
                  >
                    <CheckCircle size={20} strokeWidth={1.5} />
                  </button>
                )}
                <button 
                  onClick={(e) => onDelete(word.id, e)} 
                  className="text-gray-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={20} strokeWidth={1.5} />
                </button>
                <ChevronRight size={20} className="text-gray-300" strokeWidth={1.5} />
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Floating Action Bar */}
      <div className="fixed bottom-[3.4rem] left-0 right-0 z-20">
        <div className="bg-white shadow-lg border border-gray-200 px-3 py-2">
          <div className="flex items-center gap-2">
            <button
              onClick={handleSelectAll}
              className="px-2.5 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-200 transition-colors"
            >
              {selectedIds.size === words.length ? '取消全选' : '全选'}
            </button>
            <button
              onClick={handleSelectTodayWords}
              className={`px-2.5 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-100 transition-colors ${
                todayWordsCount === 0 
                  ? 'cursor-not-allowed' 
                  : ''
              }`}
              disabled={todayWordsCount === 0}
            >
              今日学习 {todayWordsCount > 0 && `(${todayWordsCount})`}
            </button>
            <div className="flex-1"></div>
            {selectedIds.size > 0 && isClipboardSupported && (
              <button
                onClick={handleCopyToClipboard}
                className="flex-shrink-0 p-1.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors shadow-sm"
                title="复制选中单词"
              >
                <Copy size={16} />
              </button>
            )}
            {selectedIds.size > 0 && onSendToTutor && (
              <button
                onClick={handleSendToTutor}
                className="flex-shrink-0 p-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors shadow-sm"
                title="发送到助教"
              >
                <MessageCircle size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};