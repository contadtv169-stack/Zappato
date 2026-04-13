import { useState, useEffect, useRef } from 'react'
import { useStore } from '../../lib/store'
import { getPayments, insertPayment, updateProfile } from '../../lib/supabase'
import { createPayment, checkPayment, normalizeStatus, mpGetAccountInfo } from '../../lib/payments'
import toast from 'react-hot-toast'

const PAYMENT_PROVIDERS = [
  { id:'pixgo',       icon:'⚡', name:'PixGo',        color:'#f5c842', keyField:'pixgo_api_key',      keyLabel:'API Key', keyPlaceholder:'pk_...', url:'https://pixgo.org', desc:'Pix para negócios — 7 níveis' },
  { id:'abacatepay',  icon:'🥑', name:'Abacate Pay',  color:'#5ba352', keyField:'abacatepay_api_key', keyLabel:'API Key', keyPlaceholder:'abt_...', url:'https://abacatepay.com', desc:'Checkout otimizado' },
  { id:'cakto',       icon:'🎂', name:'Cakto',        color:'#e3783d', keyField:'cakto_api_key',      keyLabel:'API Key', keyPlaceholder:'ck_...', url:'https://cakto.com.br', desc:'Plataforma de vendas digitais' },
  { id:'mercadopago', icon:'💙', name:'Mercado Pago', color:'#009ee3', keyField:'mercadopago_token',  keyLabel:'Access Token', keyPlaceholder:'APP_USR-...', url:'https://developers.mercadopago.com', desc:'O maior meio de pagamento do BR' },
]

export default function Payments() {
  const { user, profile, setProfile } = useStore()
  const [payments, setPayments]         = useState([])
  const [loading, setLoading]           = useState(true)
  const [tab, setTab]                   = useState('overview')
  const [saving, setSaving]             = useState(false)
  const [keys, setKeys]                 = useState({
    pixgo_api_key:      profile?.pixgo_api_key || '',
    abacatepay_api_key: profile?.abacatepay_api_key || '',
    cakto_api_key:      profile?.cakto_api_key || '',
    mercadopago_token:  profile?.mercadopago_token || '',
  })
  const [defaultProvider, setDefaultProvider] = useState(profile?.default_payment_provider || 'pixgo')
  const [mpInfo, setMpInfo]             = useState(null)
  const [testingMp, setTestingMp]       = useState(false)

  // New payment form
  const [showForm, setShowForm]         = useState(false)
  const [formAmount, setFormAmount]     = useState('')
  const [formDesc, setFormDesc]         = useState('')
  const [formPayer, setFormPayer]       = useState({ name:'', email:'', cpf:'' })
  const [generatingPix, setGeneratingPix] = useState(false)
  const [generatedPix, setGeneratedPix] = useState(null)
  const [checkingInterval, setCheckingInterval] = useState(null)
  const intervalRef = useRef(null)

  useEffect(() => {
    getPayments(user.id).then(p => { setPayments(p); setLoading(false) }).catch(() => setLoading(false))
    return () => clearInterval(intervalRef.current)
  }, [])

  async function saveKeys() {
    setSaving(true)
    try {
      const updated = await updateProfile(user.id, { ...keys, default_payment_provider: defaultProvider })
      setProfile(updated)
      toast.success('Chaves de pagamento salvas! ✅')
    } catch (e) { toast.error(e.message) }
    finally { setSaving(false) }
  }

  async function testMercadoPago() {
    if (!keys.mercadopago_token) return toast.error('Insira o Access Token')
    setTestingMp(true)
    try {
      const info = await mpGetAccountInfo(keys.mercadopago_token)
      setMpInfo(info)
      toast.success(`Mercado Pago conectado: ${info.email}`)
    } catch (e) { toast.error(e.message) }
    finally { setTestingMp(false) }
  }

  async function generatePayment() {
    const amount = parseFloat(formAmount)
    if (!amount || amount < 1) return toast.error('Valor mínimo R$ 1,00')
    if (!formDesc.trim()) return toast.error('Informe a descrição')
    const hasKey = keys[PAYMENT_PROVIDERS.find(p=>p.id===defaultProvider)?.keyField]
    if (!hasKey) return toast.error(`Configure a API Key do ${defaultProvider} primeiro`)

    setGeneratingPix(true)
    try {
      const fakeProfile = { ...profile, ...keys, default_payment_provider: defaultProvider }
      const result = await createPayment({
        profile: fakeProfile,
        amount,
        description: formDesc,
        payerEmail: formPayer.email || 'client@patozap.com',
        payerName:  formPayer.name  || 'Cliente',
        payerCpf:   formPayer.cpf   || '00000000000'
      })

      // Normalize result across providers
      const pixCode = result.pixCode || result.qrCode || result.pix_qr_code || result.data?.pixCode || 'DEMO'
      const pixB64  = result.qrCodeBase64 || result.pix_qr_code_base64 || result.data?.qrCodeBase64 || null
      const extId   = result.id || result.data?.id || String(Date.now())
      const payUrl  = result.ticketUrl || result.data?.url || null

      setGeneratedPix({ pixCode, pixB64, extId, amount, provider: defaultProvider, payUrl })

      // Save to DB
      const saved = await insertPayment({
        user_id: user.id, amount, description: formDesc,
        status: 'pending', provider: defaultProvider,
        external_id: extId, pix_code: pixCode, pix_qr_base64: pixB64,
        payment_url: payUrl, expires_at: new Date(Date.now() + 1200000).toISOString(),
        created_at: new Date().toISOString()
      })
      setPayments(prev => [saved, ...prev])
      toast.success('Cobrança Pix gerada! ✅')

      // Auto-check every 15s
      let attempts = 0
      intervalRef.current = setInterval(async () => {
        attempts++
        if (attempts > 40) { clearInterval(intervalRef.current); return }
        try {
          const status = await checkPayment({ profile: fakeProfile, provider: defaultProvider, paymentId: extId })
          const norm = normalizeStatus(defaultProvider, status.status || status.state)
          if (norm === 'paid') {
            clearInterval(intervalRef.current)
            setPayments(prev => prev.map(p => p.external_id === extId ? { ...p, status:'paid' } : p))
            toast.success('✅ Pagamento confirmado!')
            setGeneratedPix(null)
          }
        } catch { /* keep trying */ }
      }, 15000)

    } catch (e) {
      // Fallback demo
      const demoCode = `00020126580014BR.GOV.BCB.PIX013638ba8614-b3c5-4b7c-8a7e-48d6a20c26640212${formDesc.slice(0,10)}5204000053039865406${parseFloat(formAmount).toFixed(2)}5802BR5913PatoZap Demo6009SAO PAULO62070503***6304ABCD`
      setGeneratedPix({ pixCode: demoCode, pixB64: null, extId: 'demo-'+Date.now(), amount, provider: defaultProvider, demo: true })
      toast.success('Cobrança gerada (modo demo — configure a API Key para produção)')
    } finally { setGeneratingPix(false) }
  }

  async function manualConfirm(payment) {
    if (!payment) return
    clearInterval(intervalRef.current)
    setPayments(prev => prev.map(p => p.external_id === payment.extId || p.id === payment.id ? { ...p, status:'paid', paid_at: new Date().toISOString() } : p))
    await updateProfile(user.id, { status: 'active', plan: defaultProvider, subscription_expires_at: new Date(Date.now()+30*86400000).toISOString() }).catch(()=>{})
    toast.success('Pagamento confirmado manualmente!')
    setGeneratedPix(null)
  }

  const totalPaid = payments.filter(p=>p.status==='paid').reduce((s,p)=>s+(p.amount||0),0)
  const pending   = payments.filter(p=>p.status==='pending').length

  return (
    <div>
      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))', gap:14, marginBottom:20 }}>
        {[['💰','Total recebido',`R$ ${totalPaid.toFixed(2).replace('.',',')}`],['📊','Pagamentos',payments.length],['⏳','Pendentes',pending]].map(([ic,l,v])=>(
          <div key={l} className="card" style={{ padding:18 }}>
            <div style={{ fontSize:22, marginBottom:6 }}>{ic}</div>
            <div style={{ fontFamily:'Syne', fontSize:22, fontWeight:800 }}>{v}</div>
            <div style={{ fontSize:11, color:'var(--text3)', marginTop:4 }}>{l}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:4, marginBottom:20, background:'var(--dark4)', borderRadius:12, padding:4 }}>
        {[['overview','💳 Cobranças'],['config','⚙️ Configurar'],['history','📋 Histórico']].map(([t,l]) => (
          <button key={t} onClick={()=>setTab(t)} style={{ flex:1, padding:'9px 6px', borderRadius:9, border:'none', cursor:'pointer', fontSize:13, fontWeight:600, fontFamily:'inherit', transition:'all .15s', background: tab===t?'var(--dark2)':'transparent', color: tab===t?'var(--green)':'var(--text3)' }}>{l}</button>
        ))}
      </div>

      {/* ── OVERVIEW / GERAR COBRANÇA ───────── */}
      {tab === 'overview' && (
        <div>
          {!generatedPix ? (
            <div className="card" style={{ marginBottom:16 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
                <h3 style={{ fontFamily:'Syne', fontSize:15, fontWeight:700 }}>Gerar cobrança Pix</h3>
                <span className="badge" style={{ fontSize:10 }}>{PAYMENT_PROVIDERS.find(p=>p.id===defaultProvider)?.icon} {defaultProvider}</span>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12 }}>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Valor (R$)</label>
                  <input className="form-input" type="number" min="1" step="0.01" placeholder="0,00" value={formAmount} onChange={e=>setFormAmount(e.target.value)} />
                </div>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Descrição</label>
                  <input className="form-input" placeholder="Ex: Plano mensal" value={formDesc} onChange={e=>setFormDesc(e.target.value)} />
                </div>
              </div>

              {showForm && (
                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:12, marginBottom:12 }}>
                  <div className="form-group" style={{ margin:0 }}>
                    <label className="form-label">Nome do pagador</label>
                    <input className="form-input" placeholder="Nome completo" value={formPayer.name} onChange={e=>setFormPayer({...formPayer,name:e.target.value})} />
                  </div>
                  <div className="form-group" style={{ margin:0 }}>
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" placeholder="pagador@email.com" value={formPayer.email} onChange={e=>setFormPayer({...formPayer,email:e.target.value})} />
                  </div>
                  <div className="form-group" style={{ margin:0 }}>
                    <label className="form-label">CPF</label>
                    <input className="form-input" placeholder="000.000.000-00" value={formPayer.cpf} onChange={e=>setFormPayer({...formPayer,cpf:e.target.value})} />
                  </div>
                </div>
              )}

              <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
                <button onClick={generatePayment} disabled={generatingPix} className="btn-primary" style={{ fontSize:14 }}>
                  {generatingPix ? <><span className="spinner" />Gerando...</> : '⚡ Gerar QR Code Pix'}
                </button>
                <button onClick={() => setShowForm(!showForm)} className="btn-ghost" style={{ fontSize:13 }}>
                  {showForm ? '− Menos campos' : '+ Dados do pagador'}
                </button>
              </div>
            </div>
          ) : (
            /* PIX GENERATED */
            <div className="card" style={{ marginBottom:16, borderColor:'var(--green-border2)' }}>
              <div style={{ textAlign:'center', marginBottom:20 }}>
                <div style={{ fontSize:14, color:'var(--green)', fontWeight:700, marginBottom:4 }}>✅ QR CODE PIX GERADO</div>
                <div style={{ fontFamily:'Syne', fontSize:32, fontWeight:800, color:'var(--green)' }}>R$ {generatedPix.amount.toFixed(2).replace('.',',')}</div>
                {generatedPix.demo && <div className="alert alert-warning" style={{ marginTop:10, fontSize:12 }}>Modo demo — configure a API Key para produção</div>}
              </div>

              {generatedPix.pixB64 && (
                <div style={{ display:'flex', justifyContent:'center', marginBottom:16 }}>
                  <img src={`data:image/png;base64,${generatedPix.pixB64}`} alt="QR Code Pix" style={{ width:200, height:200, borderRadius:12 }} />
                </div>
              )}

              <div style={{ background:'white', borderRadius:10, padding:12, marginBottom:16, wordBreak:'break-all', fontSize:11, color:'#333', fontFamily:'monospace', lineHeight:1.6, maxHeight:100, overflow:'auto' }}>
                {generatedPix.pixCode}
              </div>

              {generatedPix.payUrl && (
                <a href={generatedPix.payUrl} target="_blank" rel="noreferrer" style={{ display:'block', marginBottom:12 }}>
                  <button style={{ width:'100%', background:'var(--dark4)', border:'1px solid var(--border)', color:'var(--text2)', padding:'10px', borderRadius:9, cursor:'pointer', fontFamily:'inherit', fontSize:13 }}>
                    🔗 Abrir página de pagamento
                  </button>
                </a>
              )}

              <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
                <button onClick={() => { navigator.clipboard.writeText(generatedPix.pixCode); toast.success('Código copiado!') }} className="btn-primary" style={{ fontSize:13, flex:1 }}>📋 Copiar Código Pix</button>
                <button onClick={() => manualConfirm(generatedPix)} style={{ flex:1, background:'rgba(0,217,126,0.1)', border:'1px solid var(--green-border)', color:'var(--green)', padding:'10px', borderRadius:9, cursor:'pointer', fontSize:13, fontWeight:600, fontFamily:'inherit' }}>✅ Confirmar pagamento</button>
                <button onClick={() => { clearInterval(intervalRef.current); setGeneratedPix(null) }} className="btn-ghost" style={{ fontSize:13 }}>✕</button>
              </div>
              <p style={{ fontSize:11, color:'var(--text3)', textAlign:'center', marginTop:10 }}>Verificação automática a cada 15 segundos • Expira em 20 min</p>
            </div>
          )}
        </div>
      )}

      {/* ── CONFIG ─────────────────────────────── */}
      {tab === 'config' && (
        <div>
          <div className="card" style={{ marginBottom:16 }}>
            <h3 style={{ fontFamily:'Syne', fontSize:15, fontWeight:700, marginBottom:6 }}>Provedor padrão</h3>
            <p style={{ fontSize:13, color:'var(--text2)', marginBottom:14 }}>Usado para gerar cobranças automaticamente</p>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:10 }}>
              {PAYMENT_PROVIDERS.map(p => (
                <div key={p.id} onClick={() => setDefaultProvider(p.id)} style={{ padding:'12px', borderRadius:10, border:'1px solid '+(defaultProvider===p.id?'var(--green)':'var(--border)'), background: defaultProvider===p.id?'rgba(0,217,126,0.06)':'transparent', cursor:'pointer', textAlign:'center', transition:'all .15s' }}>
                  <div style={{ fontSize:24, marginBottom:4 }}>{p.icon}</div>
                  <div style={{ fontSize:12, fontWeight:600, color: defaultProvider===p.id?'var(--green)':'var(--text)' }}>{p.name}</div>
                </div>
              ))}
            </div>
          </div>

          {PAYMENT_PROVIDERS.map(p => (
            <div key={p.id} className="card" style={{ marginBottom:14 }}>
              <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
                <span style={{ fontSize:26 }}>{p.icon}</span>
                <div>
                  <div style={{ fontFamily:'Syne', fontWeight:700, fontSize:14 }}>{p.name}</div>
                  <div style={{ fontSize:12, color:'var(--text3)' }}>{p.desc}</div>
                </div>
                <a href={p.url} target="_blank" rel="noreferrer" style={{ marginLeft:'auto', fontSize:11, color:'var(--green)' }}>Docs →</a>
              </div>
              <div style={{ display:'flex', gap:10 }}>
                <input className="form-input" type="password" placeholder={p.keyPlaceholder}
                  value={keys[p.keyField] || ''} onChange={e => setKeys({...keys, [p.keyField]: e.target.value})} style={{ flex:1, fontSize:13 }} />
                {p.id === 'mercadopago' && (
                  <button onClick={testMercadoPago} disabled={testingMp} className="btn-outline" style={{ fontSize:12, flexShrink:0 }}>
                    {testingMp ? <><span className="spinner" />...</> : '🔌 Testar'}
                  </button>
                )}
              </div>
              {p.id === 'mercadopago' && mpInfo && (
                <div className="alert alert-success" style={{ marginTop:10, fontSize:12 }}>✅ {mpInfo.first_name} {mpInfo.last_name} • {mpInfo.email}</div>
              )}
            </div>
          ))}

          <button onClick={saveKeys} disabled={saving} className="btn-primary" style={{ fontSize:14, padding:'12px 28px' }}>
            {saving ? <><span className="spinner" />Salvando...</> : '💾 Salvar todas as chaves'}
          </button>
        </div>
      )}

      {/* ── HISTORY ─────────────────────────────── */}
      {tab === 'history' && (
        <div>
          {loading ? (
            <div style={{ textAlign:'center', padding:40 }}><div className="spinner" style={{ margin:'0 auto' }} /></div>
          ) : payments.length === 0 ? (
            <div className="card" style={{ textAlign:'center', padding:48 }}>
              <div style={{ fontSize:40, marginBottom:12 }}>💳</div>
              <p style={{ color:'var(--text2)', fontSize:14 }}>Nenhum pagamento ainda. Gere sua primeira cobrança!</p>
            </div>
          ) : (
            <div className="card" style={{ padding:0, overflow:'hidden' }}>
              <table style={{ width:'100%', borderCollapse:'collapse', tableLayout:'fixed' }}>
                <thead>
                  <tr style={{ borderBottom:'1px solid var(--border)', background:'var(--dark4)' }}>
                    {['Data','Descrição','Valor','Provedor','Status'].map(h => <th key={h} style={{ padding:'11px 14px', textAlign:'left', fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:.5 }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p,i) => (
                    <tr key={p.id||i} style={{ borderBottom: i<payments.length-1?'1px solid var(--border)':'none' }}>
                      <td style={{ padding:'12px 14px', fontSize:12, color:'var(--text3)' }}>{p.created_at?new Date(p.created_at).toLocaleDateString('pt-BR'):'-'}</td>
                      <td style={{ padding:'12px 14px', fontSize:13, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.description}</td>
                      <td style={{ padding:'12px 14px', fontFamily:'Syne', fontWeight:700, color:'var(--green)', fontSize:14 }}>R$ {(p.amount||0).toFixed(2).replace('.',',')}</td>
                      <td style={{ padding:'12px 14px' }}>
                        <span style={{ fontSize:11, color:'var(--text3)', textTransform:'capitalize' }}>
                          {PAYMENT_PROVIDERS.find(pp=>pp.id===p.provider)?.icon || '💳'} {p.provider||'pix'}
                        </span>
                      </td>
                      <td style={{ padding:'12px 14px' }}>
                        <span className={`badge ${p.status==='paid'?'':p.status==='pending'?'badge-yellow':'badge-red'}`} style={{ fontSize:10 }}>
                          {p.status==='paid'?'✓ Pago':p.status==='pending'?'⏳ Pendente':p.status==='expired'?'✗ Expirado':'✗ Falhou'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
