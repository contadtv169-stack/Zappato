import { useState } from 'react'
import { useStore } from '../../lib/store'
import { updateProfile } from '../../lib/supabase'
import toast from 'react-hot-toast'

export default function Settings() {
  const { user, profile, setProfile } = useStore()
  const [name, setName] = useState(profile?.name || '')
  const [company, setCompany] = useState(profile?.company || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [autoMsg, setAutoMsg] = useState(profile?.auto_greeting || 'Olá! Bem-vindo ao nosso atendimento. Em breve um de nossos atendentes irá te responder. 😊')
  const [awayMsg, setAwayMsg] = useState(profile?.away_message || 'No momento estamos fora do horário de atendimento. Retornaremos em breve!')
  const [saving, setSaving] = useState(false)

  async function saveSettings() {
    setSaving(true)
    try {
      const updated = await updateProfile(user.id, {
        name, company, phone,
        auto_greeting: autoMsg,
        away_message: awayMsg
      })
      setProfile(updated)
      toast.success('Configurações salvas!')
    } catch (e) { toast.error(e.message) }
    finally { setSaving(false) }
  }

  return (
    <div>
      {/* Profile */}
      <div className="card" style={{ marginBottom:20 }}>
        <h3 style={{ fontFamily:'Syne', fontSize:16, fontWeight:700, marginBottom:20 }}>Dados da Conta</h3>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:16 }}>
          <div className="form-group" style={{ margin:0 }}>
            <label className="form-label">Nome</label>
            <input className="form-input" value={name} onChange={e=>setName(e.target.value)} placeholder="Seu nome" />
          </div>
          <div className="form-group" style={{ margin:0 }}>
            <label className="form-label">Empresa</label>
            <input className="form-input" value={company} onChange={e=>setCompany(e.target.value)} placeholder="Nome da empresa" />
          </div>
          <div className="form-group" style={{ margin:0 }}>
            <label className="form-label">Telefone</label>
            <input className="form-input" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+55 11 99999-0000" />
          </div>
          <div className="form-group" style={{ margin:0 }}>
            <label className="form-label">Email</label>
            <input className="form-input" value={profile?.email || ''} disabled />
          </div>
        </div>
      </div>

      {/* Auto messages */}
      <div className="card" style={{ marginBottom:20 }}>
        <h3 style={{ fontFamily:'Syne', fontSize:16, fontWeight:700, marginBottom:20 }}>Mensagens Automáticas</h3>
        <div className="form-group">
          <label className="form-label">🤝 Saudação inicial (enviada ao primeiro contato)</label>
          <textarea className="form-input" rows={3} value={autoMsg} onChange={e=>setAutoMsg(e.target.value)} style={{ resize:'vertical' }} />
        </div>
        <div className="form-group" style={{ marginBottom:0 }}>
          <label className="form-label">🌙 Mensagem fora do horário</label>
          <textarea className="form-input" rows={3} value={awayMsg} onChange={e=>setAwayMsg(e.target.value)} style={{ resize:'vertical' }} />
        </div>
      </div>

      {/* Account info */}
      <div className="card" style={{ marginBottom:20 }}>
        <h3 style={{ fontFamily:'Syne', fontSize:16, fontWeight:700, marginBottom:16 }}>Informações da Conta</h3>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {[
            ['User ID', user?.id?.slice(0,16) + '...'],
            ['Email', user?.email],
            ['Plano', profile?.plan === 'premium' ? 'Premium' : 'Básico'],
            ['Status', profile?.status],
            ['Conta criada', profile?.created_at ? new Date(profile.created_at).toLocaleDateString('pt-BR') : 'N/A'],
          ].map(([k,v]) => (
            <div key={k} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
              <span style={{ fontSize:13, color:'var(--text3)' }}>{k}</span>
              <span style={{ fontSize:13, fontWeight:500, color:'var(--text2)' }}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      <button onClick={saveSettings} disabled={saving} className="btn-primary" style={{ fontSize:15, padding:'13px 32px' }}>
        {saving ? <><span className="spinner" />Salvando...</> : '💾 Salvar configurações'}
      </button>
    </div>
  )
}
