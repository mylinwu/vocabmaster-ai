import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import { useUIStore } from '../stores/useUIStore';

export const AlertModal: React.FC = () => {
  const { alertModal, actions } = useUIStore();
  const { isOpen, message, variant } = alertModal;

  if (!isOpen) return null;

  const getIcon = () => {
    switch (variant) {
      case 'success':
        return <CheckCircle2 size={28} />;
      case 'warning':
        return <AlertTriangle size={28} />;
      case 'error':
        return <XCircle size={28} />;
      default:
        return <Info size={28} />;
    }
  };

  const getColors = () => {
    switch (variant) {
      case 'success':
        return 'bg-green-50 text-green-500';
      case 'warning':
        return 'bg-yellow-50 text-yellow-500';
      case 'error':
        return 'bg-red-50 text-red-500';
      default:
        return 'bg-blue-50 text-blue-500';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[80] flex items-center justify-center p-6 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl transform transition-all scale-100 p-6">
        <div className="flex flex-col items-center text-center">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-4 ${getColors()}`}>
            {getIcon()}
          </div>
          
          <p className="text-gray-700 text-base mb-6 leading-relaxed px-2">
            {message}
          </p>
          
          <button 
            onClick={actions.closeAlertModal}
            className="w-full py-3 rounded-xl text-white font-semibold bg-[#07C160] hover:bg-[#06AD56] transition-colors shadow-lg shadow-green-100"
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
};
