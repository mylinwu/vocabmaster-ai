import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ChatBot } from './pages/ChatBot';
import { Dashboard } from './pages/Dashboard';
import { WordStudy } from './pages/WordStudy';
import { Settings } from './pages/Settings';
import { ApiKeyModal } from './components/ApiKeyModal';
import { ConfirmModal } from './components/ConfirmModal';
import { AlertModal } from './components/AlertModal';
import { useWordStore } from './stores/useWordStore';

const App: React.FC = () => {
  const { actions: wordActions } = useWordStore();

  // Initial Load
  useEffect(() => {
    wordActions.loadWords();
  }, [wordActions]);

  return (
    <div className="font-sans text-slate-900">
      <ApiKeyModal />
      <ConfirmModal />
      <AlertModal />
      
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/study" element={<WordStudy />} />
          <Route path="/chat" element={<ChatBot />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      
      <Navbar />
    </div>
  );
};

export default App;