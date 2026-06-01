import create from 'zustand';

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  loading: true,

  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setLoading: (loading) => set({ loading }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));

export const useChatStore = create((set, get) => ({
  messages: [],
  activeChat: null,
  contacts: [],
  typing: {},
  messageStatuses: {},

  setActiveChat: (chatId) => set({ activeChat: chatId }),
  addMessage: (message) => set((state) => ({
    messages: [...state.messages, message],
  })),
  setMessages: (messages) => set({ messages }),
  updateMessageStatus: (messageId, status) => set((state) => ({
    messageStatuses: { ...state.messageStatuses, [messageId]: status },
  })),
  setTyping: (userId, isTyping) => set((state) => ({
    typing: isTyping
      ? { ...state.typing, [userId]: true }
      : { ...state.typing, [userId]: false },
  })),
  setContacts: (contacts) => set({ contacts }),
  addContact: (contact) => set((state) => ({
    contacts: [...state.contacts, contact],
  })),
  clearMessages: () => set({ messages: [] }),
}));

export const useStatusStore = create((set) => ({
  statuses: [],
  myStatus: null,

  setStatuses: (statuses) => set({ statuses }),
  setMyStatus: (status) => set({ myStatus: status }),
  addStatus: (status) => set((state) => ({
    statuses: [...state.statuses, status],
  })),
}));
