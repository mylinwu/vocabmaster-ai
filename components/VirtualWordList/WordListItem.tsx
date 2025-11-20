import React from 'react';
import { CheckCircle, Trash2, ChevronRight, RotateCcw, Check } from 'lucide-react';
import type { WordRecord } from '../../types';

interface WordListItemProps {
  word: WordRecord;
  isSelected: boolean;
  isDragging: boolean;
  isDraggedOver: boolean;
  onClick: (word: string, id?: string) => void;
  onToggleSelect: (id: string, e: React.MouseEvent) => void;
  onMouseDown: (id: string, e: React.MouseEvent) => void;
  onMouseEnter: (id: string) => void;
  onToggleLearned: (id: string) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
}

export const WordListItem: React.FC<WordListItemProps> = React.memo(({
  word,
  isSelected,
  isDragging,
  isDraggedOver,
  onClick,
  onToggleSelect,
  onMouseDown,
  onMouseEnter,
  onToggleLearned,
  onDelete,
}) => {
  return (
    <div
      data-word-id={word.id}
      onClick={() => !isDragging && onClick(word.word, word.id)}
      onMouseEnter={() => onMouseEnter(word.id)}
      className={`group bg-white mb-3 rounded-xl transition-colors flex items-center justify-between px-4 h-[60px] mx-4 ${
        isDragging
          ? 'cursor-default select-none'
          : 'cursor-pointer active:bg-gray-50'
      } ${
        isDragging && isDraggedOver
          ? 'ring-2 ring-[#07C160] ring-opacity-30'
          : ''
      }`}
    >
      <div className="flex items-center gap-3 overflow-hidden">
        <button
          data-checkbox-id={word.id}
          onClick={(e) => onToggleSelect(word.id, e)}
          onMouseDown={(e) => onMouseDown(word.id, e)}
          className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all flex-shrink-0 ${
            isSelected ? 'bg-[#07C160] border-[#07C160]' : 'border-gray-300 hover:border-[#07C160]'
          }`}
        >
          {isSelected && <Check size={16} className="text-white stroke-[3]" />}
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
            onClick={(e) => {
              e.stopPropagation();
              onToggleLearned(word.id);
            }}
            className="text-gray-300 hover:text-amber-500 transition-colors"
            title="Review Again"
          >
            <RotateCcw size={20} strokeWidth={1.5} />
          </button>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleLearned(word.id);
            }}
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
  );
});
