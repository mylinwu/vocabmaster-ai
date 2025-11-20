import React from 'react';
import { Copy, MessageCircle } from 'lucide-react';

interface FloatingActionBarProps {
  selectedCount: number;
  totalCount: number;
  todayCount: number;
  isClipboardSupported: boolean;
  onSelectAll: () => void;
  onSelectToday: () => void;
  onCopy: () => void;
  onSendToTutor?: () => void;
}

export const FloatingActionBar: React.FC<FloatingActionBarProps> = React.memo(({
  selectedCount,
  totalCount,
  todayCount,
  isClipboardSupported,
  onSelectAll,
  onSelectToday,
  onCopy,
  onSendToTutor,
}) => {
  // 未选择任何单词时，不显示底部操作栏
  if (selectedCount === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-[3.4rem] left-0 right-0 z-20">
      <div className="bg-white shadow-lg border border-gray-200 px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            onClick={onSelectAll}
            className="px-2.5 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-200 transition-colors"
          >
            {selectedCount === totalCount ? '取消全选' : '全选'}
          </button>
          <button
            onClick={onSelectToday}
            className={`px-2.5 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-100 transition-colors ${
              todayCount === 0 ? 'cursor-not-allowed' : ''
            }`}
            disabled={todayCount === 0}
          >
            今日学习 {todayCount > 0 && `(${todayCount})`}
          </button>
          <div className="flex-1" />
          {selectedCount > 0 && isClipboardSupported && (
            <button
              onClick={onCopy}
              className="flex-shrink-0 p-1.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors shadow-sm"
              title="复制选中单词"
            >
              <Copy size={16} />
            </button>
          )}
          {selectedCount > 0 && onSendToTutor && (
            <button
              onClick={onSendToTutor}
              className="flex-shrink-0 p-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors shadow-sm"
              title="发送到助教"
            >
              <MessageCircle size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
