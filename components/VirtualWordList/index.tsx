import React, { useRef, useState, useCallback, useEffect, useLayoutEffect, useMemo } from 'react';
import { WordRecord } from '../../types';
import { WordListItem } from './WordListItem';
import { FloatingActionBar } from './FloatingActionBar';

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

export const VirtualWordList: React.FC<Props> = ({ 
  words, 
  onWordClick, 
  onToggleLearned, 
  onDelete, 
  onBatchLearn, 
  onSendToTutor, 
  header, 
  stickyHeader, 
  uiActions 
}) => {
  // Refs
  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const draggedIdsRef = useRef<Set<string>>(new Set());
  
  // State
  const [scrollTop, setScrollTop] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [dragMode, setDragMode] = useState<'select' | 'deselect'>('select');

  // Keep track of selectedIds in ref to access in stable callbacks
  const selectedIdsRef = useRef(selectedIds);
  useEffect(() => {
    selectedIdsRef.current = selectedIds;
  }, [selectedIds]);

  // Keep drag state in ref for event listeners
  const dragStateRef = useRef({ isDragging, dragMode });
  useEffect(() => {
    dragStateRef.current = { isDragging, dragMode };
  }, [isDragging, dragMode]);

  // Update header height when it changes
  useLayoutEffect(() => {
    if (headerRef.current) {
      setHeaderHeight(headerRef.current.offsetHeight);
    }
  }, [header]);

  // Virtual List Calculations
  const { visibleWords, paddingTop, totalListHeight } = useMemo(() => {
    const totalHeight = words.length * ITEM_HEIGHT;
    const containerHeight = containerRef.current?.clientHeight || 600;
    const effectiveScrollTop = Math.max(0, scrollTop - headerHeight);
    const startIndex = Math.max(0, Math.floor(effectiveScrollTop / ITEM_HEIGHT) - OVERSCAN);
    const endIndex = Math.min(
      words.length,
      Math.ceil((effectiveScrollTop + containerHeight) / ITEM_HEIGHT) + OVERSCAN
    );
    
    return {
      visibleWords: words.slice(startIndex, endIndex),
      paddingTop: startIndex * ITEM_HEIGHT,
      totalListHeight: totalHeight
    };
  }, [words, scrollTop, headerHeight]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    // Prevent scrolling during drag selection
    if (dragStateRef.current.isDragging) {
      e.preventDefault();
      return;
    }
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const handleToggleSelect = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  }, []);

  const handleCheckboxMouseEnter = useCallback((id: string) => {
    if (!dragStateRef.current.isDragging) return;
    
    if (!draggedIdsRef.current.has(id)) {
      draggedIdsRef.current.add(id);
      
      setSelectedIds(prev => {
        const newSet = new Set(prev);
        if (dragStateRef.current.dragMode === 'select') {
          newSet.add(id);
        } else {
          newSet.delete(id);
        }
        return newSet;
      });
    }
  }, []);

  const handleCheckboxMouseDown = useCallback((id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const currentSelected = selectedIdsRef.current;
    const mode = currentSelected.has(id) ? 'deselect' : 'select';
    
    setIsDragging(true);
    setDragMode(mode);
    draggedIdsRef.current = new Set([id]);
    
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (mode === 'select') newSet.add(id);
      else newSet.delete(id);
      return newSet;
    });
  }, []);

  const handleDragEnd = useCallback(() => {
    if (dragStateRef.current.isDragging) {
      setIsDragging(false);
      draggedIdsRef.current.clear();
    }
  }, []);

  // Actions
  const handleSelectAll = useCallback(() => {
    if (selectedIds.size === words.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(words.map(w => w.id)));
    }
  }, [selectedIds.size, words]);

  const handleSelectTodayWords = useCallback(() => {
    const todayWordIds = words
      .filter(word => {
        if (!word.activeAt) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return word.activeAt >= today.getTime();
      })
      .map(word => word.id);
    
    setSelectedIds(new Set(todayWordIds));
  }, [words]);

  const todayWordsCount = useMemo(() => words.filter(word => {
    if (!word.activeAt) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return word.activeAt >= today.getTime();
  }).length, [words]);

  const handleSendToTutorAction = useCallback(() => {
    if (onSendToTutor && selectedIds.size > 0) {
      const selectedWords = words.filter(w => selectedIds.has(w.id)).map(w => w.word);
      onSendToTutor(selectedWords);
      setSelectedIds(new Set());
    }
  }, [onSendToTutor, selectedIds, words]);

  const handleCopyToClipboard = useCallback(async () => {
    if (selectedIds.size === 0) return;
    
    const selectedWords = words.filter(w => selectedIds.has(w.id)).map(w => w.word);
    const textToCopy = selectedWords.join(', ');
    
    try {
      await navigator.clipboard.writeText(textToCopy);
      if (uiActions) {
        uiActions.openAlertModal(`已复制 ${selectedWords.length} 个单词到剪切板`, 'success');
      }
    } catch (err) {
      console.error('复制失败:', err);
      if (uiActions) {
        uiActions.openAlertModal('复制失败，请重试', 'error');
      }
    }
  }, [selectedIds, words, uiActions]);

  const isClipboardSupported = typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function';

  // Global Mouse/Touch End Listeners
  useEffect(() => {
    if (!isDragging) return;
    
    const handleGlobalEnd = () => handleDragEnd();
    document.addEventListener('mouseup', handleGlobalEnd);
    document.addEventListener('touchend', handleGlobalEnd);
    document.addEventListener('touchcancel', handleGlobalEnd);
    
    return () => {
      document.removeEventListener('mouseup', handleGlobalEnd);
      document.removeEventListener('touchend', handleGlobalEnd);
      document.removeEventListener('touchcancel', handleGlobalEnd);
    };
  }, [isDragging, handleDragEnd]);

  // Native Touch/Wheel Listeners for Container (Prevent Scroll & Handle Touch Move)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleNativeTouchMove = (e: TouchEvent) => {
      if (dragStateRef.current.isDragging) {
        e.preventDefault();
        e.stopPropagation();
        
        const touch = e.touches[0];
        const element = document.elementFromPoint(touch.clientX, touch.clientY);
        
        let wordElement = element;
        while (wordElement && !wordElement.hasAttribute('data-word-id')) {
          wordElement = wordElement.parentElement;
        }
        
        if (wordElement) {
          const wordId = wordElement.getAttribute('data-word-id');
          if (wordId) {
            handleCheckboxMouseEnter(wordId);
          }
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (dragStateRef.current.isDragging) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    container.addEventListener('touchmove', handleNativeTouchMove, { passive: false });
    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('touchmove', handleNativeTouchMove);
      container.removeEventListener('wheel', handleWheel);
    };
  }, [handleCheckboxMouseEnter]);

  // Native Touch Start Listener for Checkboxes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleNativeTouchStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      const button = target.closest('button[data-checkbox-id]');
      
      if (button) {
        e.preventDefault();
        e.stopPropagation();
        const wordId = button.getAttribute('data-checkbox-id');
        if (wordId) {
          handleCheckboxMouseDown(wordId, e as any);
        }
      }
    };

    container.addEventListener('touchstart', handleNativeTouchStart, { passive: false });
    return () => {
      container.removeEventListener('touchstart', handleNativeTouchStart);
    };
  }, [handleCheckboxMouseDown]);

  return (
    <div 
      ref={containerRef}
      onScroll={handleScroll}
      className={`overflow-y-auto w-full h-full no-scrollbar relative ${selectedIds.size > 0 ? 'pb-28' : 'pb-14'} ${
        isDragging ? 'touch-none overflow-hidden' : ''
      }`}
      style={{
        overscrollBehavior: isDragging ? 'none' : 'auto'
      }}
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
            <WordListItem
              key={word.id}
              word={word}
              isSelected={selectedIds.has(word.id)}
              isDragging={isDragging}
              isDraggedOver={draggedIdsRef.current.has(word.id)}
              onClick={onWordClick}
              onToggleSelect={handleToggleSelect}
              onMouseDown={handleCheckboxMouseDown}
              onMouseEnter={handleCheckboxMouseEnter}
              onToggleLearned={onToggleLearned}
              onDelete={onDelete}
            />
          ))}
        </div>
      </div>
      
      <FloatingActionBar 
        selectedCount={selectedIds.size}
        totalCount={words.length}
        todayCount={todayWordsCount}
        isClipboardSupported={isClipboardSupported}
        onSelectAll={handleSelectAll}
        onSelectToday={handleSelectTodayWords}
        onCopy={handleCopyToClipboard}
        onSendToTutor={onSendToTutor ? handleSendToTutorAction : undefined}
      />
    </div>
  );
};