import React, { useState, useEffect, useMemo, useRef } from 'react';
import { RotateCcw, Check, RefreshCw, AlertCircle, Settings as SettingsIcon, ChevronDown, Search, X } from 'lucide-react';
import { useSettingsStore, Prompts } from '../stores/useSettingsStore';
import { useUIStore } from '../stores/useUIStore';
import { checkConnectionAndGetModels } from '../services/llmService';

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
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [modelSearchQuery, setModelSearchQuery] = useState('');
  const modelDropdownRef = useRef<HTMLDivElement>(null);
  const modelSearchInputRef = useRef<HTMLInputElement>(null);
  
  // Check if default AI is available from environment
  const hasDefaultAI = !!(import.meta.env.VITE_AI_API_KEY && import.meta.env.VITE_AI_MODEL);

  // Filtered models based on search query
  const filteredModels = useMemo(() => {
    if (!modelSearchQuery.trim()) return availableModels;
    const query = modelSearchQuery.toLowerCase();
    return availableModels.filter(m => m.toLowerCase().includes(query));
  }, [availableModels, modelSearchQuery]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(event.target as Node)) {
        setModelDropdownOpen(false);
        setModelSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (modelDropdownOpen && modelSearchInputRef.current) {
      modelSearchInputRef.current.focus();
    }
  }, [modelDropdownOpen]);
  
  // Prompts state
  const [activeTab, setActiveTab] = useState<'general' | 'prompts'>('general');
  const [prompts, setPrompts] = useState(store.prompts);

  // Sync state with store when store changes (e.g. after save)
  useEffect(() => {
    setTempKey(store.apiKey);
    setTempUrl(store.baseUrl);
    setTempModel(store.model);
    setTempUseDefaultAI(store.useDefaultAI);
    setPrompts(store.prompts);
  }, [store.apiKey, store.baseUrl, store.model, store.useDefaultAI, store.prompts]);

  // Check for unsaved changes
  const hasChanges = useMemo(() => {
    const keyChanged = tempKey !== store.apiKey;
    const urlChanged = tempUrl !== store.baseUrl;
    const modelChanged = tempModel !== store.model;
    const useDefaultAIChanged = tempUseDefaultAI !== store.useDefaultAI;
    const promptsChanged = JSON.stringify(prompts) !== JSON.stringify(store.prompts);
    return keyChanged || urlChanged || modelChanged || useDefaultAIChanged || promptsChanged;
  }, [tempKey, tempUrl, tempModel, tempUseDefaultAI, prompts, store]);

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
      </div>

      <div className="p-4 space-y-6 flex-1 overflow-y-auto">
        {activeTab === 'general' ? (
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
                  <div className="flex-1 min-w-0 relative" ref={modelDropdownRef}>
                    {/* Selected value display / trigger */}
                    <button
                      type="button"
                      onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-[#07C160] text-left flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate text-sm">{tempModel || '请选择模型'}</span>
                      <ChevronDown size={16} className={`text-gray-400 flex-shrink-0 transition-transform ${modelDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {/* Dropdown panel */}
                    {modelDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                        {/* Search input */}
                        <div className="p-2 border-b border-gray-100">
                          <div className="relative">
                            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                              ref={modelSearchInputRef}
                              type="text"
                              value={modelSearchQuery}
                              onChange={(e) => setModelSearchQuery(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  setModelDropdownOpen(false);
                                  setModelSearchQuery('');
                                }
                              }}
                              placeholder="搜索模型..."
                              className="w-full pl-8 pr-8 py-2 text-sm bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:border-[#07C160]"
                            />
                            {modelSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setModelSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                        
                        {/* Options list */}
                        <div className="max-h-48 overflow-y-auto">
                          {filteredModels.length > 0 ? (
                            filteredModels.map(m => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => {
                                  setTempModel(m);
                                  setModelDropdownOpen(false);
                                  setModelSearchQuery('');
                                }}
                                className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 flex items-center justify-between transition-colors ${
                                  tempModel === m ? 'bg-green-50 text-[#07C160]' : 'text-gray-700'
                                }`}
                              >
                                <span className="truncate">{m}</span>
                                {tempModel === m && <Check size={14} className="flex-shrink-0 text-[#07C160]" />}
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-4 text-sm text-gray-400 text-center">
                              未找到匹配的模型
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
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
        ) : (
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
      </div>
    </div>
  );
};