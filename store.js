import { create } from 'zustand'
import { supabase, getProfile } from './supabase'

export const useStore = create((set, get) => ({
  // ─── AUTH ──────────────────────────────────────────────────────
  user: null,
  profile: null,
  authLoading: true,

  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  setAuthLoading: (v) => set({ authLoading: v }),

  loadProfile: async (userId) => {
    try {
      const profile = await getProfile(userId)
      set({ profile })
      return profile
    } catch {
      return null
    }
  },

  // ─── CHATS ─────────────────────────────────────────────────────
  chats: [],
  selectedChatId: null,
  messages: [],
  messagesLoading: false,

  setChats: (chats) => set({ chats }),
  selectChat: (id) => set({ selectedChatId: id }),
  setMessages: (messages) => set({ messages }),
  setMessagesLoading: (v) => set({ messagesLoading: v }),

  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),

  updateChatLocally: (chatId, updates) =>
    set((s) => ({
      chats: s.chats.map((c) => c.id === chatId ? { ...c, ...updates } : c)
    })),

  // ─── UI ─────────────────────────────────────────────────────────
  sidebarTab: 'overview',
  setSidebarTab: (tab) => set({ sidebarTab: tab }),

  // ─── WHATSAPP STATUS ──────────────────────────────────────────
  wpConnected: false,
  setWpConnected: (v) => set({ wpConnected: v }),
}))

// ─── INIT AUTH LISTENER ───────────────────────────────────────────
export async function initAuth() {
  const { data: { session } } = await supabase.auth.getSession()

  if (session?.user) {
    useStore.getState().setUser(session.user)
    await useStore.getState().loadProfile(session.user.id)
  }
  useStore.getState().setAuthLoading(false)

  supabase.auth.onAuthStateChange(async (event, session) => {
    if (session?.user) {
      useStore.getState().setUser(session.user)
      await useStore.getState().loadProfile(session.user.id)
    } else {
      useStore.setState({ user: null, profile: null })
    }
  })
}
