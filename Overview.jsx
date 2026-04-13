import { useStore } from '../../lib/store'
import { useNavigate } from 'react-router-dom'

export default function Overview() {
  const { profile, chats } = useStore()
  const navigate = useNavigate()

  const total = chats.length
  const open = chats.filter(c => c.status === 'open').length
  const attending = chats.filter(c => c.status === 'attending').length
  const closed = chats.filter(c => c.status === 'closed').length

  const trialEnds = profile?.trial_ends_at ? new Date(profile.trial_ends_at) : null
  const daysLeft = trialEnds ? Math.max(0, Math.ceil((trialEnds - new Date()) / 86400000)) : 0

  const stats = [
    { label:'Total de Conversas', value: total, sub:'todos os status', icon:'💬' },
    { label:'Em Aberto', value: open, sub:'aguardando atendimento', icon:'🟡' },
    { label:'Em Atendimento', value: attending, sub:'ativos agora', icon:'🟢' },
    { label:'Finalizados', value: closed, sub:'resolvidos', icon:'✅' },
  ]

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%' }}>
      <div style={{ padding:'16px 24px', borderBottom:'1px solid var(--border)', background:'var(--dark2)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <h1 style={{ fontFamily:'Syne', fontSize:20, fontWeight:700 }}>Visão Geral</h1>
        <span style={{ fontSize:13, color:'var(--text2)' }}>{new Date().toLocaleDateString('pt-BR', { weekday:'long', day:'numeric', month:'long' })}</span>
      </div>
      <div style={{ flex:1, overflowY:'auto', padding:24 }}>

        {/* Welcome */}
        <div className="card" style={{ marginBottom:20, background:'linear-gradient(135deg,rgba(0,217,126,0.1),rgba(0,217,126,0.04))', borderColor:'var(--green-border2)' }}>
          <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:16 }}>
            <div>
              <h2 style={{ fontFamily:'Syne', fontSize:22, fontWeight:700, marginBottom:6 }}>
                Olá, {profile?.name?.split(' ')[0] || 'usuário'}! 👋
              </h2>
              <p style={{ color:'var(--text2)', fontSize:14 }}>
                {profile?.status === 'trial' && daysLeft > 0
                  ? `Você tem ${daysLeft} dias de teste grátis restantes.`
                  : profile?.status === 'active'
                  ? `Plano ${profile.plan === 'premium' ? 'Premium' : 'Básico'} ativo.`
                  : 'Seu período de teste expirou.'}
              </p>
            </div>
            {profile?.status === 'trial' && (
              <button onClick={() => navigate('/dashboard/plan')} className="btn-primary" style={{ fontSize:14, padding:'10px 20px' }}>
                👑 Assinar agora
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:16, marginBottom:24 }}>
          {stats.map(s => (
            <div key={s.label} className="card" style={{ padding:20 }}>
              <div style={{ fontSize:10, fontWeight:700, color:'var(--text3)', letterSpacing:.5, textTransform:'uppercase', marginBottom:10, display:'flex', alignItems:'center', gap:6 }}>
                <span>{s.icon}</span>{s.label}
              </div>
              <div style={{ fontFamily:'Syne', fontSize:36, fontWeight:800, color:'var(--text)', lineHeight:1 }}>{s.value}</div>
              <div style={{ fontSize:12, color:'var(--text3)', marginTop:6 }}>{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <h3 style={{ fontFamily:'Syne', fontSize:16, fontWeight:700, marginBottom:16 }}>Ações rápidas</h3>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:12, marginBottom:28 }}>
          {[
            { icon:'💬', label:'Ver atendimentos', desc:`${open} conversas abertas`, path:'/dashboard/chats', color:'var(--green)' },
            { icon:'🔗', label:'Conectar WhatsApp', desc:'Via QR Code, Green API ou Z-API', path:'/dashboard/integrations', color:'#9F7AEA' },
            { icon:'🤖', label:'Configurar IA', desc:'Inserir API Key OpenAI', path:'/dashboard/ai', color:'#F6AD55' },
            { icon:'💳', label:'Pagamentos', desc:'Configurar Pix', path:'/dashboard/payments', color:'#68D391' },
          ].map(a => (
            <button key={a.label} onClick={() => navigate(a.path)} style={{
              background:'var(--dark3)', border:'1px solid var(--border)', borderRadius:14, padding:18,
              cursor:'pointer', textAlign:'left', transition:'all .2s', color:'var(--text)'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='var(--green-border2)'; e.currentTarget.style.transform='translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.transform='' }}>
              <div style={{ fontSize:28, marginBottom:10 }}>{a.icon}</div>
              <div style={{ fontFamily:'Syne', fontSize:14, fontWeight:700, marginBottom:4 }}>{a.label}</div>
              <div style={{ fontSize:12, color:'var(--text3)' }}>{a.desc}</div>
            </button>
          ))}
        </div>

        {/* Recent chats */}
        {chats.length > 0 && (
          <>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
              <h3 style={{ fontFamily:'Syne', fontSize:16, fontWeight:700 }}>Conversas recentes</h3>
              <button onClick={() => navigate('/dashboard/chats')} style={{ fontSize:13, color:'var(--green)', background:'none', border:'none', cursor:'pointer' }}>Ver todas →</button>
            </div>
            <div className="card" style={{ padding:0, overflow:'hidden' }}>
              {chats.slice(0, 5).map((c, i) => (
                <div key={c.id} onClick={() => navigate('/dashboard/chats')} style={{
                  padding:'14px 18px', display:'flex', alignItems:'center', gap:14,
                  borderBottom: i < Math.min(chats.length, 5) - 1 ? '1px solid var(--border)' : 'none',
                  cursor:'pointer', transition:'background .15s'
                }}
                onMouseEnter={e=>e.currentTarget.style.background='var(--dark4)'}
                onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <div style={{ width:40, height:40, borderRadius:'50%', background:'var(--green)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#080D0B', fontSize:14, flexShrink:0 }}>
                    {(c.contact_name||'?').charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:600, fontSize:14 }}>{c.contact_name || c.contact_number}</div>
                    <div style={{ fontSize:12, color:'var(--text3)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.last_message || 'Sem mensagens'}</div>
                  </div>
                  <span className={`badge ${c.status==='open'?'badge-yellow':c.status==='attending'?'':' badge-gray'}`} style={{ fontSize:10, flexShrink:0 }}>
                    {c.status === 'open' ? 'Aberto' : c.status === 'attending' ? 'Atendendo' : 'Finalizado'}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {chats.length === 0 && (
          <div className="card" style={{ textAlign:'center', padding:48 }}>
            <div style={{ fontSize:48, marginBottom:16 }}>💬</div>
            <h3 style={{ fontFamily:'Syne', fontSize:18, fontWeight:700, marginBottom:8 }}>Nenhuma conversa ainda</h3>
            <p style={{ color:'var(--text2)', fontSize:14, marginBottom:24 }}>Conecte seu WhatsApp para começar a receber mensagens.</p>
            <button onClick={() => navigate('/dashboard/integrations')} className="btn-primary" style={{ fontSize:14 }}>
              Conectar WhatsApp
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
