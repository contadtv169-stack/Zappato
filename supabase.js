import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://yitszskqhbtuplwotgon.supabase.co',
  'sb_publishable_kGVUjQWRFyPSavfHp309Vg_ObSw2ifj'
)

export async function signUp({ email, password, name, plan }) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name, plan } } })
  if (error) throw error
  if (data.user) {
    const trialEnds = new Date()
    trialEnds.setDate(trialEnds.getDate() + 7)
    await supabase.from('profiles').insert({
      id: data.user.id, email, name, plan, status: 'trial',
      trial_ends_at: trialEnds.toISOString(),
      ai_api_key: '', whatsapp_provider: '', whatsapp_instance: '',
      whatsapp_token: '', whatsapp_connected: false,
    })
  }
  return data
}

export async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data
}

export async function signOut() { await supabase.auth.signOut() }

export async function getProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
  if (error) throw error
  return data
}

export async function updateProfile(userId, updates) {
  const { data, error } = await supabase.from('profiles').update(updates).eq('id', userId).select().single()
  if (error) throw error
  return data
}

export async function getChats(userId) {
  const { data, error } = await supabase.from('chats').select('*').eq('user_id', userId).order('updated_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function upsertChat(chat) {
  const { data, error } = await supabase.from('chats').upsert(chat, { onConflict: 'id' }).select().single()
  if (error) throw error
  return data
}

export async function updateChatStatus(chatId, status) {
  const { error } = await supabase.from('chats').update({ status, updated_at: new Date().toISOString() }).eq('id', chatId)
  if (error) throw error
}

export async function getMessages(chatId) {
  const { data, error } = await supabase.from('messages').select('*').eq('chat_id', chatId).order('created_at', { ascending: true })
  if (error) throw error
  return data || []
}

export async function insertMessage(msg) {
  const { data, error } = await supabase.from('messages').insert(msg).select().single()
  if (error) throw error
  return data
}

export async function getPayments(userId) {
  const { data, error } = await supabase.from('payments').select('*').eq('user_id', userId).order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function insertPayment(payment) {
  const { data, error } = await supabase.from('payments').insert(payment).select().single()
  if (error) throw error
  return data
}

export async function getAllUsers() {
  const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function toggleUserStatus(userId, status) {
  const { error } = await supabase.from('profiles').update({ status }).eq('id', userId)
  if (error) throw error
}

export function subscribeToChats(userId, callback) {
  return supabase.channel('chats:' + userId)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chats', filter: `user_id=eq.${userId}` }, callback)
    .subscribe()
}

export function subscribeToMessages(chatId, callback) {
  return supabase.channel('messages:' + chatId)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` }, callback)
    .subscribe()
}
