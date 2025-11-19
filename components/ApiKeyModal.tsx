import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, AlertCircle } from 'lucide-react';
import { useUIStore } from '../stores/useUIStore';

export const ApiKeyModal: React.FC = () => {
  const navigate = useNavigate();
  const { showApiKeyMissingModal, actions } = useUIStore();

  if (!showApiKeyMissingModal) return null;

  const handleGoToSettings = () => {
    actions.setShowApiKeyMissingModal(false);
    navigate('/settings');
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-6 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl transform transition-all scale-100 p-6">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
            <AlertCircle size={32} className="text-red-500" />
          </div>
          <h3 className="text-xl font-bold text-[#111111] mb-2">未配置模型 API Key</h3>
          <p className="text-gray-500 text-sm mb-6 leading-relaxed">
            检测到您尚未配置 API Key。要使用 AI 单词分析、助教对话等功能，请先前往设置页面进行配置。
          </p>
          
          <div className="flex gap-3 w-full">
            <button 
              onClick={() => actions.setShowApiKeyMissingModal(false)}
              className="flex-1 py-3 rounded-xl text-gray-600 font-semibold bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
            <button 
              onClick={handleGoToSettings}
              className="flex-1 py-3 rounded-xl bg-[#07C160] text-white font-semibold hover:bg-[#06AD56] transition-colors shadow-lg shadow-green-100 flex items-center justify-center gap-2"
            >
              <Settings size={18} />
              去设置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};