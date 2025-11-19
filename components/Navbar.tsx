
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Book, Search, MessageCircle, Settings } from 'lucide-react';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const navItemClass = (path: string) => 
    `flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors duration-200 ${
      currentPath === path ? 'text-[#07C160]' : 'text-[#999999]'
    }`;

  return (
    <div className="fixed bottom-0 left-0 w-full bg-[#F7F7F7] border-t border-gray-200 h-[calc(3.5rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] z-50">
      <div className="flex items-center justify-around h-14 max-w-md mx-auto">
        <button className={navItemClass('/')} onClick={() => navigate('/')}>
          <Book size={24} strokeWidth={currentPath === '/' ? 2.5 : 2} />
          <span className="text-[10px] font-medium">单词本</span>
        </button>
        
        <button className={navItemClass('/study')} onClick={() => navigate('/study')}>
          <div className={`transition-transform duration-200 ${currentPath === '/study' ? 'scale-110' : ''}`}>
             <Search size={24} strokeWidth={currentPath === '/study' ? 2.5 : 2} />
          </div>
          <span className="text-[10px] font-medium">学习</span>
        </button>

        <button className={navItemClass('/chat')} onClick={() => navigate('/chat')}>
          <MessageCircle size={24} strokeWidth={currentPath === '/chat' ? 2.5 : 2} />
          <span className="text-[10px] font-medium">助教</span>
        </button>

        <button className={navItemClass('/settings')} onClick={() => navigate('/settings')}>
          <Settings size={24} strokeWidth={currentPath === '/settings' ? 2.5 : 2} />
          <span className="text-[10px] font-medium">设置</span>
        </button>
      </div>
    </div>
  );
};
