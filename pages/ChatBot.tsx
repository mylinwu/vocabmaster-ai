import React, { useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useChatStore } from '../stores/useChatStore';

export const ChatBot: React.FC = () => {
  const { messages, input, isGenerating, initialMessageQueue, actions } = useChatStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (initialMessageQueue) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      actions.clearInitialMessage();
    }
  }, [initialMessageQueue, actions]);

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem-env(safe-area-inset-bottom))] bg-[#EDEDED]">
      {/* Header */}
      <div className="px-4 py-3 bg-[#EDEDED] border-b border-gray-200 sticky top-0 z-10 text-center">
        <h2 className="font-semibold text-[#111111] text-lg">AI 助教</h2>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 w-full no-scrollbar">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
             <div className={`px-4 py-2.5 rounded-lg max-w-[85%] text-[16px] leading-snug relative shadow-sm ${
               msg.role === 'user' 
               ? 'bg-[#07C160] text-white' 
               : 'bg-white text-[#111111]'
             }`}>
               {/* Little triangle tail simulation could go here but standard rounded rect is common in modern UI */}
               {msg.text === '' && msg.role === 'model' && isGenerating ? (
                  <div className="flex space-x-1 h-5 items-center">
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75"></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150"></div>
                  </div>
               ) : (
                 msg.role === 'user' ? (
                    msg.text
                 ) : (
                   <div className="markdown-body text-[#111111]">
                      <ReactMarkdown
                        components={{
                          p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                          ul: ({node, ...props}) => <ul className="list-disc pl-5 mb-2 space-y-1" {...props} />,
                          ol: ({node, ...props}) => <ol className="list-decimal pl-5 mb-2 space-y-1" {...props} />,
                          li: ({node, ...props}) => <li className="pl-1" {...props} />,
                          code: ({node, ...props}) => <code className="bg-gray-100 px-1 rounded text-xs font-mono text-red-500" {...props} />,
                          strong: ({node, ...props}) => <strong className="font-semibold" {...props} />,
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                   </div>
                 )
               )}
             </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 bg-[#F7F7F7] border-t border-gray-200 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="max-w-3xl mx-auto flex gap-3 items-center">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => actions.setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && actions.sendMessage()}
            placeholder="随便问点什么..."
            className="flex-1 bg-white text-[#111111] placeholder-gray-400 rounded-lg px-4 py-2.5 focus:outline-none"
            disabled={isGenerating}
          />
          <button 
            onClick={() => actions.sendMessage()}
            disabled={!input.trim() || isGenerating}
            className="p-2.5 bg-[#07C160] text-white rounded-lg active:bg-[#06AD56] disabled:opacity-50 transition-colors"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};