import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { useUIStore } from '../stores/useUIStore';

export const ConfirmModal: React.FC = () => {
  const { confirmModal, actions } = useUIStore();
  const { isOpen, title, message, confirmText, cancelText, variant, onConfirm } = confirmModal;

  if (!isOpen) return null;

  const handleConfirm = () => {
    onConfirm();
    actions.closeConfirmModal();
  };

  const isDanger = variant === 'danger';

  return (
    <div className="fixed inset-0 bg-black/60 z-[80] flex items-center justify-center p-6 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl transform transition-all scale-100 p-6">
        <div className="flex flex-col items-center text-center">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-4 ${isDanger ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'}`}>
            {isDanger ? <AlertTriangle size={28} /> : <Info size={28} />}
          </div>
          
          <h3 className="text-xl font-bold text-[#111111] mb-2">{title}</h3>
          <p className="text-gray-500 text-sm mb-6 leading-relaxed px-2">
            {message}
          </p>
          
          <div className="flex gap-3 w-full">
            <button 
              onClick={actions.closeConfirmModal}
              className="flex-1 py-3 rounded-xl text-gray-600 font-semibold bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              {cancelText || "取消"}
            </button>
            <button 
              onClick={handleConfirm}
              className={`flex-1 py-3 rounded-xl text-white font-semibold transition-colors shadow-lg flex items-center justify-center gap-2 ${
                isDanger 
                  ? 'bg-red-500 hover:bg-red-600 shadow-red-100' 
                  : 'bg-[#07C160] hover:bg-[#06AD56] shadow-green-100'
              }`}
            >
              {confirmText || "确认"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};