import { useState, useEffect, useRef } from 'react'
import { useStore } from '../../lib/store'
import { getMessages, insertMessage, updateChatStatus, upsertChat } from '../../lib/supabase'
import { getAIReply } from '../../lib/ai'
import toast from 'react-hot-toast'

const STATUS_LABELS = { open:'Aberto', attending:'Em atendimento', closed:'Finalizado' }
const STATUS_COLORS = { open:'badge-yellow', attending:'', closed:'badge-gray' }

export default function Chats() {
  const { user, profile, chats, selectedChatId, selectChat, messages, setMessages, addMessage, messagesLoading, setMessagesLoading, updateChatLocally } = useStore()
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const messagesEndRef = useRef(null)

  const selectedChat = chats.find(c => c.id === selectedChatId)

  useEffect(() => {
    if (!selectedChatId) return
    setMessagesLoading(true)
    getMessages(selectedChatId)
      .then(setMessages)
      .catch(console.error)
      .finally(() => setMessagesLoading(false))
  }, [selectedChatId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior:'smooth' })
  }, [messages])

  const filteredChats = chats
    .filter(c => filter === 'all' || c.status === filter)
    .filter(c => !search || (c.contact_name||'').toLowerCase().includes(search.toLowerCase()) || (c.contact_number||'').includes(search))

  async function sendMessage() {
    if (!input.trim() || !selectedChatId || sending) return
    const text = input.trim()
    setInput('')
    setSending(true)
    try {
      const msg = await insertMessage({
        chat_id: selectedChatId,
        user_id: user.id,
        text,
        type: 'sent',
        created_at: new Date().toISOString()
      })
      addMessage(msg)
      await updateChatLocally(selectedChatId, { last_message: text, updated_at: new Date().toISOString() })
      await upsertChat({ id: selectedChatId, last_message: text, updated_at: new Date().toISOString(), user_id: user.id })
    } catch (e) {
      toast.error('Erro ao enviar: ' + e.message)
      setInput(text)
    } finally { setSending(false) }
  }

  async function requestAIResponse() {
    if (!selectedChat || !profile?.ai_api_key) {
      toast.error('Configure sua API Key da IA primeiro')
      return
    }
    setAiLoading(true)
    try {
      const history = messages.slice(-10).map(m => ({
        role: m.type === 'sent' ? 'assistant' : 'user',
        content: m.text
      }))
      const { text: aiText } = await getAIReply({
        profile,
        messages: history
      })
      const msg = await insertMessage({
        chat_id: selectedChatId,
        user_id: user.id,
        text: aiText,
        type: 'ai',
        created_at: new Date().toISOString()
      })
      addMessage(msg)
      toast.success('IA respondeu!')
    } catch (e) {
      toast.error(e.message)
    } finally { setAiLoading(false) }
  }

  async function changeStatus(chatId, status) {
    try {
      await updateChatStatus(chatId, status)
      updateChatLocally(chatId, { status })
      toast.success(`Status: ${STATUS_LABELS[status]}`)
    } catch (e) {
      toast.error('Erro ao atualizar status')
    }
  }

  async function createTestChat() {
    const names = ['Maria Silva','João Costa','Ana Lima','Pedro Souza','Carla Mendes']
    const name = names[Math.floor(Math.random() * names.length)]
    const msgs = ['Olá, preciso de ajuda!', 'Quero saber o preço', 'Tem disponível?', 'Como funciona?', 'Podem me ajudar?']
    const lastMsg = msgs[Math.floor(Math.random() * msgs.length)]
    try {
      const chat = await upsertChat({
        user_id: user.id,
        contact_name: name,
        contact_number: `+55 11 9${Math.floor(Math.random()*9000+1000)}-${Math.floor(Math.random()*9000+1000)}`,
        status: 'open',
        last_message: lastMsg,
        source: 'whatsapp',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      useStore.getState().setChats([chat, ...chats])
      toast.success('Conversa de teste criada!')
    } catch (e) {
      toast.error('Erro: ' + e.message)
    }
  }

  return (
    <div style={{ display:'flex', height:'100vh', flexDirection:'column' }}>
      <div style={{ padding:'16px 24px', borderBottom:'1px solid var(--border)', background:'var(--dark2)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <h1 style={{ fontFamily:'Syne', fontSize:20, fontWeight:700 }}>Atendimentos</h1>
        <button onClick={createTestChat} className="btn-outline" style={{ padding:'8px 16px', fontSize:13 }}>+ Novo Chat (Teste)</button>
      </div>

      <div style={{ flex:1, display:'grid', gridTemplateColumns:'300px 1fr', overflow:'hidden' }}>

        {/* ─── CHAT LIST ─────────────────────────────────────── */}
        <div style={{ borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column', background:'var(--dark2)', overflow:'hidden' }}>
          {/* Search */}
          <div style={{ padding:'12px 14px', borderBottom:'1px solid var(--border)' }}>
            <input
              className="form-input"
              placeholder="🔍 Buscar conversa..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ fontSize:13, padding:'9px 12px' }}
            />
          </div>
          {/* Filter tabs */}
          <div style={{ display:'flex', padding:'8px 10px', gap:6, borderBottom:'1px solid var(--border)' }}>
            {[['all','Todos'],['open','Abertos'],['attending','Atendendo'],['closed','Finalizados']].map(([v,l]) => (
              <button key={v} onClick={() => setFilter(v)} style={{
                fontSize:11, fontWeight:600, padding:'5px 10px', borderRadius:8, border:'none', cursor:'pointer', transition:'all .15s',
                background: filter===v ? 'var(--green)' : 'transparent',
                color: filter===v ? '#080D0B' : 'var(--text3)'
              }}>{l}</button>
            ))}
          </div>
          {/* List */}
          <div style={{ flex:1, overflowY:'auto' }}>
            {filteredChats.length === 0 ? (
              <div style={{ padding:32, textAlign:'center' }}>
                <div style={{ fontSize:36, marginBottom:12 }}>💬</div>
                <p style={{ fontSize:13, color:'var(--text3)' }}>Nenhuma conversa</p>
              </div>
            ) : filteredChats.map(chat => (
              <div
                key={chat.id}
                onClick={() => selectChat(chat.id)}
                style={{
                  padding:'13px 14px', cursor:'pointer', display:'flex', alignItems:'center', gap:12,
                  borderBottom:'1px solid rgba(0,217,126,0.04)', transition:'background .15s',
                  background: selectedChatId === chat.id ? 'rgba(0,217,126,0.08)' : 'transparent',
                  borderLeft: selectedChatId === chat.id ? '2px solid var(--green)' : '2px solid transparent'
                }}
                onMouseEnter={e => { if(selectedChatId !== chat.id) e.currentTarget.style.background='rgba(0,217,126,0.03)' }}
                onMouseLeave={e => { if(selectedChatId !== chat.id) e.currentTarget.style.background='transparent' }}
              >
                <div style={{ width:42, height:42, borderRadius:'50%', background:'var(--green)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#080D0B', fontSize:16, flexShrink:0 }}>
                  {(chat.contact_name||'?').charAt(0).toUpperCase()}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:3 }}>
                    <span style={{ fontSize:14, fontWeight:600, color:'var(--text)' }}>{chat.contact_name || 'Desconhecido'}</span>
                    <span style={{ fontSize:10, color:'var(--text3)', flexShrink:0 }}>{chat.updated_at ? new Date(chat.updated_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}) : ''}</span>
                  </div>
                  <div style={{ fontSize:12, color:'var(--text3)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{chat.last_message || 'Sem mensagens'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ─── CHAT WINDOW ───────────────────────────────────── */}
        {selectedChat ? (
          <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>
            {/* Header */}
            <div style={{ padding:'13px 20px', borderBottom:'1px solid var(--border)', background:'var(--dark3)', display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
              <div style={{ width:40, height:40, borderRadius:'50%', background:'var(--green)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#080D0B', flexShrink:0 }}>
                {(selectedChat.contact_name||'?').charAt(0).toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight:600, fontSize:15 }}>{selectedChat.contact_name || 'Desconhecido'}</div>
                <div style={{ fontSize:12, color:'var(--text3)' }}>{selectedChat.contact_number}</div>
              </div>
              <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                <span className={`badge ${STATUS_COLORS[selectedChat.status]}`} style={{ fontSize:11 }}>
                  {STATUS_LABELS[selectedChat.status]}
                </span>
                {['open','attending','closed'].filter(s=>s!==selectedChat.status).map(s => (
                  <button key={s} onClick={() => changeStatus(selectedChat.id, s)} style={{
                    background:'rgba(0,217,126,0.08)', border:'1px solid var(--border)', color:'var(--green)',
                    fontSize:11, fontWeight:600, padding:'5px 10px', borderRadius:7, cursor:'pointer', transition:'all .15s'
                  }}>
                    → {STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex:1, overflowY:'auto', padding:20, display:'flex', flexDirection:'column', gap:10 }}>
              {messagesLoading ? (
                <div style={{ display:'flex', justifyContent:'center', alignItems:'center', height:'100%' }}>
                  <div className="spinner" />
                </div>
              ) : messages.length === 0 ? (
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', color:'var(--text3)', gap:12 }}>
                  <div style={{ fontSize:42 }}>💬</div>
                  <p style={{ fontSize:14 }}>Nenhuma mensagem ainda</p>
                  <p style={{ fontSize:12 }}>Use o campo abaixo para responder</p>
                </div>
              ) : messages.map((msg, i) => (
                <div key={msg.id || i} style={{ display:'flex', flexDirection:'column', maxWidth:'72%', alignSelf: msg.type==='sent' ? 'flex-end' : 'flex-start' }}>
                  {msg.type === 'ai' && (
                    <div style={{ fontSize:10, color:'var(--green)', fontWeight:700, marginBottom:3, letterSpacing:.5 }}>🤖 RESPOSTA DA IA</div>
                  )}
                  <div style={{
                    padding:'10px 14px', borderRadius: msg.type==='sent' ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                    background: msg.type==='sent' ? 'var(--green)' : msg.type==='ai' ? 'rgba(0,217,126,0.08)' : 'var(--dark4)',
                    border: msg.type==='ai' ? '1px solid var(--border)' : 'none',
                    color: msg.type==='sent' ? '#080D0B' : 'var(--text)',
                    fontSize:14, lineHeight:1.5, fontWeight: msg.type==='sent' ? 500 : 400
                  }}>
                    {msg.text}
                  </div>
                  <div style={{ fontSize:10, color:'var(--text4)', marginTop:3, padding:'0 4px', textAlign: msg.type==='sent' ? 'right' : 'left' }}>
                    {msg.created_at ? new Date(msg.created_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}) : ''}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div style={{ padding:'14px 18px', borderTop:'1px solid var(--border)', background:'var(--dark3)', flexShrink:0 }}>
              <div style={{ display:'flex', gap:8, marginBottom:8 }}>
                <button onClick={requestAIResponse} disabled={aiLoading || !profile?.ai_api_key} style={{
                  background:'rgba(0,217,126,0.08)', border:'1px solid var(--border)', color: profile?.ai_api_key ? 'var(--green)' : 'var(--text3)',
                  fontSize:12, fontWeight:600, padding:'6px 12px', borderRadius:7, cursor: profile?.ai_api_key ? 'pointer' : 'not-allowed',
                  display:'flex', alignItems:'center', gap:6, transition:'all .15s', fontFamily:'inherit'
                }}>
                  {aiLoading ? <><span className="spinner" style={{ width:14, height:14 }} />Gerando...</> : '🤖 Resposta com IA'}
                </button>
                {!profile?.ai_api_key && <span style={{ fontSize:11, color:'var(--text3)', alignSelf:'center' }}>Configure sua API Key nas configurações de IA</span>}
              </div>
              <div style={{ display:'flex', gap:10, alignItems:'flex-end' }}>
                <textarea
                  className="form-input"
                  placeholder="Digite sua mensagem..."
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if(e.key==='Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }}}
                  rows={1}
                  style={{ flex:1, resize:'none', maxHeight:100, fontSize:14, padding:'11px 14px' }}
                />
                <button onClick={sendMessage} disabled={sending || !input.trim()} className="btn-primary" style={{ padding:'11px 18px', fontSize:18, flexShrink:0 }}>
                  {sending ? <span className="spinner" style={{ width:16, height:16 }} /> : '➤'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', gap:16, color:'var(--text3)' }}>
            <div style={{ fontSize:56 }}>💬</div>
            <h3 style={{ fontFamily:'Syne', fontSize:20, fontWeight:700, color:'var(--text2)' }}>Selecione uma conversa</h3>
            <p style={{ fontSize:14 }}>Escolha um chat da lista à esquerda para começar a atender</p>
          </div>
        )}
      </div>
    </div>
  )
}
