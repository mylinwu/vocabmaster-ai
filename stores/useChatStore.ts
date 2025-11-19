
import { create } from 'zustand';
import { ChatMessage } from '../types';
import { chatWithTutorStream } from '../services/llmService';
import { useUIStore } from './useUIStore';

interface ChatState {
  messages: ChatMessage[];
  input: string;
  isGenerating: boolean;
  initialMessageQueue: string | null;

  actions: {
    setMessages: (messages: ChatMessage[]) => void;
    setInput: (text: string) => void;
    setInitialMessage: (text: string) => void;
    clearInitialMessage: () => void;
    sendMessage: () => Promise<void>;
  }
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [
    { role: 'model', text: "你好！我是你的 AI 英语助教。关于语法、词汇或口语练习，尽管问我！", timestamp: Date.now() }
  ],
  input: '',
  isGenerating: false,
  initialMessageQueue: null,

  actions: {
    setMessages: (messages) => set({ messages }),
    setInput: (text) => set({ input: text }),
    setInitialMessage: (text) => set({ initialMessageQueue: text, input: text }),
    clearInitialMessage: () => set({ initialMessageQueue: null }),

    sendMessage: async () => {
      const { input, isGenerating, messages } = get();
      if (!input.trim() || isGenerating) return;

      const userText = input;
      const userMsg: ChatMessage = { role: 'user', text: userText, timestamp: Date.now() };
      const botMsgTimestamp = Date.now() + 1;

      set({ 
        messages: [...messages, userMsg, { role: 'model', text: '', timestamp: botMsgTimestamp }],
        input: '',
        isGenerating: true 
      });

      try {
        const history = messages.map(m => ({
          role: m.role as 'user' | 'model',
          content: m.text
        }));

        const stream = await chatWithTutorStream(history, userText);
        
        let fullText = '';
        for await (const chunk of stream) {
          fullText += chunk;
          set(state => ({
             messages: state.messages.map(msg => 
                msg.timestamp === botMsgTimestamp 
                  ? { ...msg, text: fullText }
                  : msg
             )
          }));
        }

      } catch (error: any) {
        if (error.message === "MISSING_API_KEY") {
            useUIStore.getState().actions.setShowApiKeyMissingModal(true);
            // Remove the empty loading message if failed
            set(state => ({ 
                messages: state.messages.filter(m => m.timestamp !== botMsgTimestamp),
                isGenerating: false
            }));
            return;
        }

        let errMsg = "抱歉，连接错误，请重试。";
        const errorMsg: ChatMessage = { role: 'model', text: errMsg, timestamp: Date.now() };
        set(state => ({ messages: [...state.messages, errorMsg] }));
      } finally {
        set({ isGenerating: false });
      }
    }
  }
}));