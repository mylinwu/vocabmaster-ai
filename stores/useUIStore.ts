import { create } from 'zustand';

interface ConfirmModalState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'neutral';
  onConfirm: () => void;
}

interface AlertModalState {
  isOpen: boolean;
  message: string;
  variant?: 'success' | 'info' | 'warning' | 'error';
}

interface UIState {
  showImportModal: boolean;
  showApiKeyMissingModal: boolean;
  searchQuery: string;
  activeWordId: string | null;
  
  // Confirm Modal State
  confirmModal: ConfirmModalState;
  
  // Alert Modal State
  alertModal: AlertModalState;
  
  actions: {
    setShowImportModal: (show: boolean) => void;
    setShowApiKeyMissingModal: (show: boolean) => void;
    setSearchQuery: (query: string) => void;
    setActiveWordId: (id: string | null) => void;
    
    // Confirm Modal Actions
    openConfirmModal: (params: Omit<ConfirmModalState, 'isOpen'>) => void;
    closeConfirmModal: () => void;
    
    // Alert Modal Actions
    openAlertModal: (message: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
    closeAlertModal: () => void;
    
    resetUI: () => void;
  }
}

const initialConfirmState: ConfirmModalState = {
  isOpen: false,
  title: '',
  message: '',
  confirmText: '确认',
  cancelText: '取消',
  variant: 'neutral',
  onConfirm: () => {},
};

const initialAlertState: AlertModalState = {
  isOpen: false,
  message: '',
  variant: 'info',
};

export const useUIStore = create<UIState>((set) => ({
  showImportModal: false,
  showApiKeyMissingModal: false,
  searchQuery: '',
  activeWordId: null,
  
  confirmModal: initialConfirmState,
  alertModal: initialAlertState,

  actions: {
    setShowImportModal: (show) => set({ showImportModal: show }),
    setShowApiKeyMissingModal: (show) => set({ showApiKeyMissingModal: show }),
    setSearchQuery: (query) => set({ searchQuery: query }),
    setActiveWordId: (id) => set({ activeWordId: id }),
    
    openConfirmModal: (params) => set({
      confirmModal: {
        ...initialConfirmState, // Reset defaults
        ...params,
        isOpen: true
      }
    }),
    
    closeConfirmModal: () => set((state) => ({
      confirmModal: { ...state.confirmModal, isOpen: false }
    })),
    
    openAlertModal: (message, variant = 'info') => set({
      alertModal: {
        isOpen: true,
        message,
        variant
      }
    }),
    
    closeAlertModal: () => set((state) => ({
      alertModal: { ...state.alertModal, isOpen: false }
    })),

    resetUI: () => set({ 
      showImportModal: false, 
      showApiKeyMissingModal: false,
      searchQuery: '', 
      activeWordId: null,
      confirmModal: initialConfirmState,
      alertModal: initialAlertState
    }),
  }
}));