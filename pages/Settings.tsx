import React, { useState, useEffect, useMemo } from 'react';
import { RotateCcw, Check, RefreshCw, AlertCircle, Settings as SettingsIcon, Trash2, Database } from 'lucide-react';
import { useSettingsStore, Prompts } from '../stores/useSettingsStore';
import { useUIStore } from '../stores/useUIStore';
import { checkConnectionAndGetModels } from '../services/llmService';
import { CacheService } from '../services/cacheService';

export const Settings: React.FC = () => {
  const store = useSettingsStore();
  const { actions: uiActions } = useUIStore();
  
  const [tempKey, setTempKey] = useState(store.apiKey);
  const [tempUrl, setTempUrl] = useState(store.baseUrl);
  const [tempModel, setTempModel] = useState(store.model);
  const [tempUseDefaultAI, setTempUseDefaultAI] = useState(store.useDefaultAI);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'none' | 'success' | 'error'>('none');

  // Cache settings
  const [tempCacheSize, setTempCacheSize] = useState(store.cacheSize);
  const [tempEnablePersistence, setTempEnablePersistence] = useState(store.enablePersistence);
  
  // Check if default AI is available from environment
  const hasDefaultAI = !!(import.meta.env.VITE_AI_API_KEY && import.meta.env.VITE_AI_MODEL);
  
  // Prompts state
  const [activeTab, setActiveTab] = useState<'general' | 'prompts' | 'system'>('general');
  const [prompts, setPrompts] = useState(store.prompts);

  // Sync state with store when store changes (e.g. after save)
  useEffect(() => {
    setTempKey(store.apiKey);
    setTempUrl(store.baseUrl);
    setTempModel(store.model);
    setTempUseDefaultAI(store.useDefaultAI);
    setPrompts(store.prompts);
    setTempCacheSize(store.cacheSize);
    setTempEnablePersistence(store.enablePersistence);
  }, [store.apiKey, store.baseUrl, store.model, store.useDefaultAI, store.prompts, store.cacheSize, store.enablePersistence]);

  // Check for unsaved changes
  const hasChanges = useMemo(() => {
    const keyChanged = tempKey !== store.apiKey;
    const urlChanged = tempUrl !== store.baseUrl;
    const modelChanged = tempModel !== store.model;
    const useDefaultAIChanged = tempUseDefaultAI !== store.useDefaultAI;
    const promptsChanged = JSON.stringify(prompts) !== JSON.stringify(store.prompts);
    const cacheSizeChanged = tempCacheSize !== store.cacheSize;
    const persistenceChanged = tempEnablePersistence !== store.enablePersistence;
    return keyChanged || urlChanged || modelChanged || useDefaultAIChanged || promptsChanged || cacheSizeChanged || persistenceChanged;
  }, [tempKey, tempUrl, tempModel, tempUseDefaultAI, prompts, tempCacheSize, tempEnablePersistence, store]);

  const handleFetchModels = async () => {
    setLoadingModels(true);
    setConnectionStatus('none');
    
    // We need to temporarily use the input values for the check
    // But we don't save them to the global store yet
    store.actions.setApiKey(tempKey);
    store.actions.setBaseUrl(tempUrl);

    try {
      const models = await checkConnectionAndGetModels();
      setAvailableModels(models);
      setConnectionStatus('success');
    } catch (e) {
      console.error(e);
      setConnectionStatus('error');
      setAvailableModels([]);
    } finally {
      setLoadingModels(false);
    }
  };

  const handleSave = () => {
    store.actions.setApiKey(tempKey);
    store.actions.setBaseUrl(tempUrl);
    store.actions.setModel(tempModel);
    store.actions.setUseDefaultAI(tempUseDefaultAI);
    store.actions.setCacheSize(tempCacheSize);
    store.actions.setEnablePersistence(tempEnablePersistence);
    
    Object.entries(prompts).forEach(([k, v]) => {
      store.actions.updatePrompt(k as keyof Prompts, v as string);
    });
    
    // Visual feedback
    const btn = document.getElementById('save-btn');
    if(btn) {
        btn.innerText = "已保存";
        setTimeout(() => btn.innerText = "保存", 2000);
    }
  };

  const handleResetPrompts = () => {
    uiActions.openConfirmModal({
      title: "重置提示词",
      message: "确定要将所有提示词恢复为默认值吗？您所做的修改将丢失。",
      variant: 'danger',
      onConfirm: () => {
        store.actions.resetPrompts();
      }
    });
  };

  const handleClearCache = () => {
    uiActions.openConfirmModal({
      title: "清空缓存",
      message: "确定要清空所有单词分析缓存吗？这将需要重新联网分析单词。",
      variant: 'danger',
      onConfirm: () => {
        try {
          CacheService.clear();
          // Visual feedback can be added here
        } catch (e) {
          console.error("Failed to clear cache", e);
        }
      }
    });
  };

  const promptConfig: Record<keyof Prompts, { title: string; desc?: string }> = {
    baseInfo: { title: "基础信息分析", desc: "{{word}} 当前学习的单词" },
    mnemonic: { title: "记忆锦囊", desc: "{{word}} 当前学习的单词" },
    etymology: { title: "词源与故事", desc: "{{word}} 当前学习的单词" },
    examples: { title: "例句生成", desc: "{{word}} 当前学习的单词" },
    relations: { title: "关联词汇", desc: "{{word}} 当前学习的单词" },
    recommendation: { title: "单词推荐", desc: "{{topic}} 用户输入的主题" },
    chatSystem: { title: "AI 助教人设" }
  };

  return (
    <div className="min-h-screen bg-[#EDEDED] pb-14 flex flex-col">
      <header className="bg-white px-4 py-3 border-b border-gray-200 sticky top-0 z-10 flex justify-between items-center h-14">
        <h1 className="text-lg font-bold text-[#111111] flex items-center gap-2">
          <SettingsIcon size={20} />
          应用设置
        </h1>
        
        {hasChanges && (
          <button 
            id="save-btn"
            onClick={handleSave}
            className="bg-[#07C160] text-white px-4 py-1.5 rounded-lg text-sm font-bold shadow-sm active:bg-[#06AD56] transition-all animate-fade-in"
          >
            保存
          </button>
        )}
      </header>

      <div className="flex p-2 bg-white border-b border-gray-200 gap-2 overflow-x-auto">
        <button 
          onClick={() => setActiveTab('general')}
          className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === 'general' ? 'bg-[#07C160] text-white' : 'bg-gray-100 text-gray-600'}`}
        >
          模型配置
        </button>
        <button 
          onClick={() => setActiveTab('prompts')}
          className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === 'prompts' ? 'bg-[#07C160] text-white' : 'bg-gray-100 text-gray-600'}`}
        >
          自定义提示词
        </button>
        <button
          onClick={() => setActiveTab('system')}
          className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === 'system' ? 'bg-[#07C160] text-white' : 'bg-gray-100 text-gray-600'}`}
        >
          系统设置
        </button>
      </div>

      <div className="p-4 space-y-6 flex-1 overflow-y-auto">
        {activeTab === 'general' && (
          <div className="space-y-4">
            {hasDefaultAI && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-xl border border-green-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#07C160] mb-1">使用默认 AI 助手</h3>
                    <p className="text-xs text-gray-600">已配置环境变量，可直接使用默认 AI 模型</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempUseDefaultAI}
                      onChange={(e) => setTempUseDefaultAI(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#07C160]"></div>
                  </label>
                </div>
              </div>
            )}
            
            <div className="bg-white p-4 rounded-xl shadow-sm" style={{ opacity: tempUseDefaultAI ? 0.5 : 1 }}>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">API Key</label>
              <input 
                type="password" 
                value={tempKey}
                onChange={(e) => setTempKey(e.target.value)}
                placeholder="sk-..."
                disabled={tempUseDefaultAI}
                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-[#07C160] transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              />
              <p className="text-xs text-gray-400 mt-1">推荐使用 OpenRouter 获取各种大模型支持。</p>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">API Base URL</label>
              <input 
                type="text" 
                value={tempUrl}
                onChange={(e) => setTempUrl(e.target.value)}
                disabled={tempUseDefaultAI}
                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-[#07C160] transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Model</label>
              <div className="flex gap-2 w-full">
                {availableModels.length > 0 ? (
                  <select 
                    value={tempModel}
                    onChange={(e) => setTempModel(e.target.value)}
                    className="flex-1 min-w-0 p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-[#07C160] truncate"
                  >
                     {availableModels.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                ) : (
                  <input 
                    type="text" 
                    value={tempModel}
                    onChange={(e) => setTempModel(e.target.value)}
                    placeholder="e.g. google/gemini-2.0-flash-001"
                    disabled={tempUseDefaultAI}
                    className="flex-1 min-w-0 p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-[#07C160] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                )}
                <button 
                  onClick={handleFetchModels}
                  disabled={loadingModels || !tempKey || tempUseDefaultAI}
                  className="bg-gray-100 text-gray-600 px-3 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors flex-shrink-0"
                  title="验证连接并获取模型列表"
                >
                  {loadingModels ? <RefreshCw size={18} className="animate-spin" /> : <RefreshCw size={18} />}
                </button>
              </div>
              {connectionStatus === 'success' && <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><Check size={12} /> 连接成功，请保存设置</p>}
              {connectionStatus === 'error' && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertCircle size={12} /> 连接失败，请检查 Key 和 URL</p>}
              {tempUseDefaultAI && <p className="text-xs text-gray-500 mt-1">使用默认 AI 时，模型配置由环境变量控制</p>}
            </div>
          </div>
          </div>
        )}

        {activeTab === 'prompts' && (
          <div className="space-y-6">
             <div className="flex justify-end">
                <button 
                  onClick={handleResetPrompts}
                  className="text-xs text-red-500 flex items-center gap-1 hover:underline"
                >
                  <RotateCcw size={12} /> 重置默认
                </button>
             </div>
             {Object.entries(prompts).map(([key, value]) => {
               const config = promptConfig[key as keyof Prompts];
               return (
                 <div key={key} className="bg-white p-4 rounded-xl shadow-sm">
                   <div className="mb-2">
                      <label className="block text-sm font-bold text-gray-700">
                        {config?.title || key}
                      </label>
                      {config?.desc && (
                        <p className="text-xs text-gray-400 mt-0.5 font-mono">
                          {config.desc}
                        </p>
                      )}
                   </div>
                   <textarea 
                      value={value as string}
                      onChange={(e) => setPrompts({...prompts, [key]: e.target.value})}
                      rows={4}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#07C160]"
                   />
                 </div>
               );
             })}
          </div>
        )}

        {activeTab === 'system' && (
          <div className="space-y-4">
             <div className="bg-white p-4 rounded-xl shadow-sm">
               <h3 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
                 <Database size={16} /> 缓存配置
               </h3>

               <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">持久化存储</h4>
                      <p className="text-xs text-gray-500">关闭浏览器后是否保留缓存数据</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tempEnablePersistence}
                        onChange={(e) => setTempEnablePersistence(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#07C160]"></div>
                    </label>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <label className="text-sm font-medium text-gray-900">缓存容量限制</label>
                      <span className="text-sm text-gray-500">{tempCacheSize} 单词</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="200"
                      step="10"
                      value={tempCacheSize}
                      onChange={(e) => setTempCacheSize(parseInt(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#07C160]"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      增加缓存可以减少 API 调用，但会占用更多设备存储空间。
                    </p>
                  </div>

                  <div className="pt-2 border-t border-gray-100">
                    <button
                      onClick={handleClearCache}
                      className="w-full py-2 px-4 border border-red-200 text-red-500 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
                    >
                      <Trash2 size={16} /> 清空所有缓存
                    </button>
                  </div>
               </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};