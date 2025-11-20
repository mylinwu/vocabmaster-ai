import React, { useRef, useState } from 'react';
import { WordRecord } from '../types';
import { CheckCircle, Trash2, ChevronRight, RotateCcw } from 'lucide-react';

interface Props {
  words: WordRecord[];
  onWordClick: (word: string, wordId?: string) => void;
  onToggleLearned: (id: string) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  header?: React.ReactNode;
  stickyHeader?: React.ReactNode;
}

const ITEM_HEIGHT = 72; // Height of each word item card + margin
const OVERSCAN = 5; 

export const VirtualWordList: React.FC<Props> = ({ words, onWordClick, onToggleLearned, onDelete, header, stickyHeader }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);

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
  
  return (
    <div 
      ref={containerRef}
      onScroll={handleScroll}
      className="overflow-y-auto w-full h-full no-scrollbar relative pb-14"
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
                  onClick={(e) => { e.stopPropagation(); onToggleLearned(word.id); }}
                  className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all flex-shrink-0 ${word.isLearned ? 'bg-[#07C160] border-[#07C160]' : 'border-gray-300 hover:border-[#07C160]'}`}
                 >
                   {word.isLearned && <CheckCircle size={16} className="text-white" />}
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
    </div>
  );
};