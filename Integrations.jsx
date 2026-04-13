import { useState, useEffect, useRef } from 'react'
import { useStore } from '../../lib/store'
import { updateProfile } from '../../lib/supabase'
import { GreenAPI, ZAPI, getWhatsAppStatus, getWhatsAppQR } from '../../lib/whatsapp'
import toast from 'react-hot-toast'

const PROVIDERS = [
  {
    id: 'greenapi',
    icon: '🟢',
    name: 'Green API',
    color: '#25d366',
    desc: 'API oficial e estável para WhatsApp. Reconexão automática.',
    url: 'https://green-api.com',
    fields: [
      { key:'whatsapp_instance', label:'ID da Instância', placeholder:'1101XXXXXXXXX' },
      { key:'whatsapp_token',    label:'API Token',        placeholder:'seu-token-green-api' },
    ]
  },
  {
    id: 'zapi',
    icon: '⚡',
    name: 'Z-API',
    color: '#f5c842',
    desc: 'API brasileira para WhatsApp. Suporte a voz e mídias.',
    url: 'https://z-api.io',
    fields: [
      { key:'whatsapp_instance', label:'Instance ID',   placeholder:'seu-instance-id' },
      { key:'whatsapp_token',    label:'Client Token',  placeholder:'seu-client-token' },
    ]
  },
  {
    id: 'qrcode',
    icon: '📱',
    name: 'QR Code Direto',
    color: '#00D97E',
    desc: 'Conecte escaneando QR Code como WhatsApp Web.',
    url: null,
    fields: []
  },
]

export default function Integrations() {
  const { user, profile, setProfile, wpConnected, setWpConnected } = useStore()
  const [provider, setProvider]   = useState(profile?.whatsapp_provider || '')
  const [instance, setInstance]   = useState(profile?.whatsapp_instance || '')
  const [token, setToken]         = useState(profile?.whatsapp_token || '')
  const [saving, setSaving]       = useState(false)
  const [testing, setTesting]     = useState(false)
  const [qrData, setQrData]       = useState(null)
  const [qrLoading, setQrLoading] = useState(false)
  const [statusInfo, setStatusInfo] = useState(null)
  const pollRef = useRef(null)

  // Check connection status on mount
  useEffect(() => {
    if (profile?.whatsapp_instance && profile?.whatsapp_token) {
      checkStatus()
    }
    return () => clearInterval(pollRef.current)
  }, [])

  async function saveConfig() {
    if (!provider) return toast.error('Selecione um provedor')
    if (provider !== 'qrcode' && (!instance || !token)) return toast.error('Preencha todos os campos')
    setSaving(true)
    try {
      const updated = await updateProfile(user.id, {
        whatsapp_provider: provider, whatsapp_instance: instance,
        whatsapp_token: token, whatsapp_connected: false
      })
      setProfile(updated)
      toast.success('Configurações salvas! Teste a conexão agora.')
    } catch (e) { toast.error(e.message) }
    finally { setSaving(false) }
  }

  async function checkStatus() {
    if (!instance || !token) { toast.error('Salve as configurações primeiro'); return }
    setTesting(true)
    try {
      const fakeProfile = { ...profile, whatsapp_provider: provider, whatsapp_instance: instance, whatsapp_token: token }
      const status = await getWhatsAppStatus(fakeProfile)
      setStatusInfo(status)
      if (status.connected) {
        setWpConnected(true)
        await updateProfile(user.id, { whatsapp_connected: true })
        toast.success('✅ WhatsApp conectado e autorizado!')
      } else {
        setWpConnected(false)
        toast.error(`Status: ${status.state || 'desconectado'}. Verifique o celular.`)
      }
    } catch (e) {
      toast.error('Erro ao verificar: ' + e.message)
    } finally { setTesting(false) }
  }

  async function loadQR() {
    if (!instance || !token) return toast.error('Salve as configurações primeiro')
    setQrLoading(true)
    try {
      const fakeProfile = { ...profile, whatsapp_provider: provider, whatsapp_instance: instance, whatsapp_token: token }
      const data = await getWhatsAppQR(fakeProfile)
      if (data?.type === 'alreadyLogged') {
        setWpConnected(true)
        toast.success('✅ WhatsApp já está conectado!')
        setQrData(null)
      } else {
        // message = base64 image
        setQrData(data?.message || data?.value || null)
        // Poll for connection
        let attempts = 0
        pollRef.current = setInterval(async () => {
          attempts++
          if (attempts > 20) { clearInterval(pollRef.current); return }
          const st = await getWhatsAppStatus(fakeProfile).catch(()=>null)
          if (st?.connected) {
            clearInterval(pollRef.current)
            setWpConnected(true)
            setQrData(null)
            await updateProfile(user.id, { whatsapp_connected: true })
            toast.success('✅ WhatsApp conectado via QR Code!')
          }
        }, 5000)
      }
    } catch (e) {
      toast.error(e.message)
    } finally { setQrLoading(false) }
  }

  async function disconnect() {
    clearInterval(pollRef.current)
    setWpConnected(false)
    setQrData(null)
    setStatusInfo(null)
    await updateProfile(user.id, { whatsapp_connected: false })
    toast.success('WhatsApp desconectado')
  }

  async function sendTestMessage() {
    if (!wpConnected) return toast.error('Conecte o WhatsApp primeiro')
    const testNum = prompt('Digite um número para teste (ex: 5511999999999):')
    if (!testNum) return
    try {
      if (provider === 'greenapi') {
        await GreenAPI.sendMessage({ instanceId: instance, token, chatId: testNum, message: '🦆 PatoZap conectado com sucesso! Este é um teste de mensagem.' })
      } else if (provider === 'zapi') {
        await ZAPI.sendMessage({ instanceId: instance, token, phone: testNum, message: '🦆 PatoZap conectado com sucesso! Este é um teste de mensagem.' })
      }
      toast.success('Mensagem de teste enviada!')
    } catch (e) {
      toast.error('Erro ao enviar: ' + e.message)
    }
  }

  const selectedProvider = PROVIDERS.find(p => p.id === provider)

  return (
    <div>
      {/* Connection status */}
      <div className="card" style={{ marginBottom:20, borderColor: wpConnected ? 'var(--green-border2)' : 'var(--border)', background: wpConnected ? 'rgba(0,217,126,0.05)' : 'var(--dark3)', display:'flex', alignItems:'center', gap:14, flexWrap:'wrap' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:14, height:14, borderRadius:'50%', background: wpConnected?'var(--green)':'#ff4444', boxShadow: `0 0 10px ${wpConnected?'var(--green)':'#ff4444'}` }} />
          <span style={{ fontFamily:'Syne', fontSize:16, fontWeight:700 }}>
            WhatsApp {wpConnected ? 'Conectado ✅' : 'Desconectado'}
          </span>
        </div>
        {profile?.whatsapp_provider && (
          <span className="badge" style={{ textTransform:'uppercase', fontSize:10 }}>
            {PROVIDERS.find(p=>p.id===profile.whatsapp_provider)?.icon} {profile.whatsapp_provider}
          </span>
        )}
        <div style={{ marginLeft:'auto', display:'flex', gap:8, flexWrap:'wrap' }}>
          {wpConnected && (
            <button onClick={sendTestMessage} className="btn-outline" style={{ fontSize:13, padding:'8px 14px' }}>📨 Enviar teste</button>
          )}
          {wpConnected && (
            <button onClick={disconnect} style={{ fontSize:13, color:'#ff8080', background:'rgba(255,80,80,0.1)', border:'1px solid rgba(255,80,80,0.2)', padding:'8px 14px', borderRadius:9, cursor:'pointer', fontFamily:'inherit' }}>Desconectar</button>
          )}
        </div>
      </div>

      {/* Provider selection */}
      <h3 style={{ fontFamily:'Syne', fontSize:15, fontWeight:700, marginBottom:14 }}>Escolha o provedor</h3>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:14, marginBottom:24 }}>
        {PROVIDERS.map(p => (
          <div key={p.id} onClick={() => setProvider(p.id)} className="card" style={{ cursor:'pointer', padding:18, transition:'all .2s', borderColor: provider===p.id?'var(--green)':'var(--border)', background: provider===p.id?'rgba(0,217,126,0.05)':'var(--dark3)' }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
              <span style={{ fontSize:28 }}>{p.icon}</span>
              <div>
                <div style={{ fontFamily:'Syne', fontWeight:700, fontSize:14 }}>{p.name}</div>
                {provider===p.id && <div style={{ fontSize:10, color:'var(--green)', fontWeight:700 }}>SELECIONADO ✓</div>}
              </div>
            </div>
            <p style={{ fontSize:12, color:'var(--text2)', lineHeight:1.5, marginBottom:8 }}>{p.desc}</p>
            {p.url && <a href={p.url} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} style={{ fontSize:11, color:'var(--green)' }}>Documentação →</a>}
          </div>
        ))}
      </div>

      {/* Config form */}
      {provider && (
        <div className="card" style={{ marginBottom:20 }}>
          <h3 style={{ fontFamily:'Syne', fontSize:15, fontWeight:700, marginBottom:16 }}>
            {selectedProvider?.icon} Configurar {selectedProvider?.name}
          </h3>

          {provider === 'qrcode' ? (
            /* QR Code direct */
            <div>
              <p style={{ fontSize:14, color:'var(--text2)', marginBottom:16, lineHeight:1.7 }}>
                Para conectar via QR Code direto, você precisa de um provedor configurado (Green API ou Z-API).
                O QR Code é gerado pelo provedor e você escaneia com o WhatsApp do celular.
              </p>
              {qrData ? (
                <div style={{ textAlign:'center' }}>
                  {qrData.startsWith('data:') || qrData.length > 200 ? (
                    <img src={qrData.startsWith('data:') ? qrData : `data:image/png;base64,${qrData}`} alt="QR Code WhatsApp" style={{ width:220, height:220, margin:'0 auto 16px', display:'block', borderRadius:12 }} />
                  ) : (
                    <div style={{ width:220, height:220, background:'white', borderRadius:12, margin:'0 auto 16px', display:'flex', alignItems:'center', justifyContent:'center', color:'#333', fontSize:13 }}>
                      📱 QR Code: {qrData.slice(0,30)}...
                    </div>
                  )}
                  <p style={{ color:'var(--text2)', fontSize:13, marginBottom:12 }}>
                    Abra o WhatsApp → Menu → Dispositivos vinculados → Vincular dispositivo
                  </p>
                  <div style={{ display:'flex', alignItems:'center', gap:8, justifyContent:'center' }}>
                    <div className="spinner" />
                    <span style={{ fontSize:13, color:'var(--text3)' }}>Aguardando escaneamento...</span>
                  </div>
                </div>
              ) : (
                <button onClick={loadQR} disabled={qrLoading || !instance} className="btn-primary" style={{ fontSize:14 }}>
                  {qrLoading ? <><span className="spinner" />Gerando QR...</> : '📱 Gerar QR Code'}
                </button>
              )}
              {!instance && <p style={{ fontSize:12, color:'#ff8080', marginTop:8 }}>Configure o Instance ID e Token primeiro (Green API ou Z-API)</p>}
            </div>
          ) : (
            /* API credentials */
            <div>
              {selectedProvider?.fields.map(f => (
                <div key={f.key} className="form-group">
                  <label className="form-label">{f.label}</label>
                  <input className="form-input" type={f.key.includes('token')||f.key.includes('Token') ? 'password' : 'text'}
                    placeholder={f.placeholder}
                    value={f.key==='whatsapp_instance' ? instance : token}
                    onChange={e => f.key==='whatsapp_instance' ? setInstance(e.target.value) : setToken(e.target.value)} />
                </div>
              ))}

              <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
                <button onClick={saveConfig} disabled={saving} className="btn-primary" style={{ fontSize:13 }}>
                  {saving ? <><span className="spinner" />Salvando...</> : '💾 Salvar'}
                </button>
                <button onClick={checkStatus} disabled={testing} className="btn-outline" style={{ fontSize:13 }}>
                  {testing ? <><span className="spinner" />Verificando...</> : '🔌 Testar conexão'}
                </button>
                <button onClick={loadQR} disabled={qrLoading} className="btn-ghost" style={{ fontSize:13 }}>
                  {qrLoading ? <><span className="spinner" />...</> : '📱 Mostrar QR'}
                </button>
              </div>

              {/* QR Code inside API mode */}
              {qrData && (
                <div style={{ marginTop:16, textAlign:'center' }}>
                  <img src={qrData.startsWith('data:') ? qrData : `data:image/png;base64,${qrData}`} alt="QR" style={{ width:200, height:200, borderRadius:12, display:'block', margin:'0 auto 12px' }} onError={e => { e.target.style.display='none' }} />
                  <p style={{ fontSize:12, color:'var(--text2)' }}>Escaneie para conectar o WhatsApp</p>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6, marginTop:8 }}>
                    <div className="spinner" style={{ width:14, height:14 }} />
                    <span style={{ fontSize:12, color:'var(--text3)' }}>Aguardando escaneamento...</span>
                  </div>
                </div>
              )}

              {statusInfo && (
                <div className={`alert ${statusInfo.connected ? 'alert-success' : 'alert-error'}`} style={{ marginTop:14 }}>
                  {statusInfo.connected ? '✅ Conectado e autorizado!' : `❌ Status: ${statusInfo.state || 'desconectado'}`}
                  {statusInfo.smartphoneConnected !== undefined && ` • Celular: ${statusInfo.smartphoneConnected ? 'online' : 'offline'}`}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Webhook info */}
      {wpConnected && (
        <div className="card">
          <h3 style={{ fontFamily:'Syne', fontSize:14, fontWeight:700, marginBottom:10 }}>🔗 Webhook para receber mensagens</h3>
          <p style={{ fontSize:13, color:'var(--text2)', marginBottom:10, lineHeight:1.6 }}>
            Configure este endpoint no painel do seu provedor para receber mensagens em tempo real:
          </p>
          <div style={{ background:'var(--dark4)', borderRadius:8, padding:12, fontFamily:'monospace', fontSize:12, color:'var(--green)', display:'flex', justifyContent:'space-between', alignItems:'center', gap:10, flexWrap:'wrap' }}>
            <span>https://seu-backend.vercel.app/api/webhook/{provider}</span>
            <button onClick={() => { navigator.clipboard.writeText(`https://seu-backend.vercel.app/api/webhook/${provider}`); toast.success('Copiado!') }} style={{ fontSize:11, color:'var(--green)', background:'var(--green-light)', border:'1px solid var(--border)', padding:'4px 10px', borderRadius:6, cursor:'pointer', fontFamily:'inherit', flexShrink:0 }}>Copiar</button>
          </div>
          <p style={{ fontSize:11, color:'var(--text3)', marginTop:8 }}>
            Implante o backend em /api/webhook para integração completa em produção.
          </p>
        </div>
      )}

      {/* Payment integrations summary */}
      <h3 style={{ fontFamily:'Syne', fontSize:15, fontWeight:700, margin:'24px 0 14px' }}>Integrações de Pagamento</h3>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:12 }}>
        {[
          { name:'PixGo', icon:'⚡', key: profile?.pixgo_api_key },
          { name:'Abacate Pay', icon:'🥑', key: profile?.abacatepay_api_key },
          { name:'Cakto', icon:'🎂', key: profile?.cakto_api_key },
          { name:'Mercado Pago', icon:'💙', key: profile?.mercadopago_token },
        ].map(p => (
          <div key={p.name} className="card" style={{ padding:16 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
              <span style={{ fontSize:22 }}>{p.icon}</span>
              <span style={{ fontFamily:'Syne', fontWeight:600, fontSize:13 }}>{p.name}</span>
            </div>
            <span className={`badge ${p.key ? '' : 'badge-gray'}`} style={{ fontSize:10 }}>
              {p.key ? '● Configurado' : '○ Não configurado'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
