import { useState } from 'react'
import { useStore } from '../../lib/store'
import { updateProfile } from '../../lib/supabase'
import { createPayment } from '../../lib/payments'
import toast from 'react-hot-toast'

export default function Plan() {
  const { user, profile, setProfile } = useStore()
  const [generatingPix, setGeneratingPix] = useState(null)
  const [pixData, setPixData] = useState(null)

  const isActive = profile?.status === 'active'
  const isTrial = profile?.status === 'trial'
  const trialEnds = profile?.trial_ends_at ? new Date(profile.trial_ends_at) : null
  const daysLeft = trialEnds ? Math.max(0, Math.ceil((trialEnds - new Date()) / 86400000)) : 0
  const currentPlan = profile?.plan || 'basic'

  async function subscribe(plan) {
    const price = plan === 'premium' ? 109.90 : 39.90
    const desc = `PatoZap Plano ${plan === 'premium' ? 'Premium' : 'Básico'} - mensal`

    if (!profile?.pixgo_api_key) {
      // Demo mode - simulate payment
      setGeneratingPix(plan)
      setTimeout(async () => {
        setPixData({
          plan,
          price,
          pixCode: `00020126360014BR.GOV.BCB.PIX0114+55119999999995204000053039865406${price.toFixed(2)}5802BR5913PatoZap${plan}6009SAOPAULO62070503***6304DEMO`,
          demo: true
        })
        setGeneratingPix(null)
      }, 1000)
      return
    }

    setGeneratingPix(plan)
    try {
      const fakeProfile = { ...profile, default_payment_provider: profile?.pixgo_api_key ? 'pixgo' : profile?.mercadopago_token ? 'mercadopago' : 'pixgo' }
      const data = await createPayment({
        profile: fakeProfile,
        amount: price,
        description: desc,
        payerEmail: profile?.email || 'user@patozap.com',
        payerName: profile?.name || 'Usuário',
        payerCpf: '00000000000'
      })
      const pixCode = data.pixCode || data.qrCode || data.pix_qr_code || data.data?.pixCode || 'PIX_CODE'
      const pixB64  = data.qrCodeBase64 || data.pix_qr_code_base64 || null
      setPixData({ plan, price, pixCode, pixB64 })
    } catch (e) {
      const demoCode = `00020126580014BR.GOV.BCB.PIX013638ba8614-b3c5-4b7c-8a7e-48d6a20c26640212PatoZap${plan}5204000053039865406${price.toFixed(2)}5802BR5913PatoZap Demo6009SAOPAULO6304ABCD`
      setPixData({ plan, price, pixCode: demoCode, pixB64: null, demo: true })
    } finally { setGeneratingPix(null) }
  }

  async function confirmPayment() {
    if (!pixData) return
    try {
      const newStatus = { status: 'active', plan: pixData.plan, subscription_expires_at: new Date(Date.now() + 30*24*3600*1000).toISOString() }
      const updated = await updateProfile(user.id, newStatus)
      setProfile(updated)
      toast.success(`Plano ${pixData.plan === 'premium' ? 'Premium' : 'Básico'} ativado! 🎉`)
      setPixData(null)
    } catch (e) { toast.error(e.message) }
  }

  const plans = [
    {
      id: 'basic',
      name: 'Básico',
      price: 39.90,
      features: ['Multi atendimento (3 usuários)','QR Code WhatsApp','Histórico de conversas','Painel CRM básico','Suporte por email'],
      color: 'var(--text2)'
    },
    {
      id: 'premium',
      name: 'Premium',
      price: 109.90,
      featured: true,
      features: ['Usuários ilimitados','IA com API Key própria','Automação total','Pagamentos Pix integrado','Green API + Z-API + QR','Painel admin avançado','Suporte prioritário 24h'],
      color: 'var(--green)'
    }
  ]

  return (
    <div>
      {/* Current status */}
      <div className="card" style={{ marginBottom:24, borderColor: isActive ? 'var(--green-border)' : isTrial && daysLeft > 0 ? 'rgba(255,200,0,0.3)' : 'rgba(255,80,80,0.3)' }}>
        <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
          <div>
            <div style={{ fontSize:13, color:'var(--text3)', marginBottom:4 }}>Plano atual</div>
            <div style={{ fontFamily:'Syne', fontSize:24, fontWeight:800, marginBottom:4, textTransform:'capitalize' }}>
              {currentPlan === 'premium' ? '👑 Premium' : '⚡ Básico'}
            </div>
            <div style={{ fontSize:14, color:'var(--text2)' }}>
              {isActive ? (
                <>Ativo • Próxima cobrança: {profile?.subscription_expires_at ? new Date(profile.subscription_expires_at).toLocaleDateString('pt-BR') : 'N/A'}</>
              ) : isTrial && daysLeft > 0 ? (
                <span style={{ color:'#FFD000' }}>⏳ {daysLeft} dia{daysLeft !== 1 ? 's' : ''} de teste restante{daysLeft !== 1 ? 's' : ''}</span>
              ) : (
                <span style={{ color:'#ff8080' }}>⚠️ Período expirado — assine para continuar</span>
              )}
            </div>
          </div>
          {isActive && (
            <span className="badge">● Ativo</span>
          )}
        </div>
      </div>

      {/* Plans */}
      {!pixData ? (
        <>
          <h3 style={{ fontFamily:'Syne', fontSize:16, fontWeight:700, marginBottom:20 }}>Escolha seu plano</h3>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))', gap:20, marginBottom:24 }}>
            {plans.map(plan => (
              <div key={plan.id} className="card" style={{
                padding:32, borderRadius:22, position:'relative',
                borderColor: plan.featured ? 'var(--green)' : 'var(--border)',
                background: plan.featured ? 'rgba(0,217,126,0.03)' : 'var(--dark3)'
              }}>
                {plan.featured && (
                  <div style={{ position:'absolute', top:-13, left:'50%', transform:'translateX(-50%)', background:'var(--green)', color:'#080D0B', fontSize:11, fontWeight:800, padding:'4px 16px', borderRadius:20, whiteSpace:'nowrap' }}>✨ MAIS POPULAR</div>
                )}
                <div style={{ fontFamily:'Syne', fontSize:20, fontWeight:800, marginBottom:8 }}>{plan.name}</div>
                <div style={{ display:'flex', alignItems:'baseline', gap:4, margin:'12px 0 4px' }}>
                  <span style={{ fontSize:14, color:'var(--text2)' }}>R$</span>
                  <span style={{ fontFamily:'Syne', fontSize:44, fontWeight:800, color: plan.featured ? 'var(--green)' : 'var(--text)' }}>
                    {plan.price.toFixed(2).split('.')[0]}
                  </span>
                  <span style={{ fontSize:16, color:'var(--text2)' }}>,{plan.price.toFixed(2).split('.')[1]}</span>
                </div>
                <div style={{ fontSize:13, color:'var(--text3)', marginBottom:20 }}>por mês via Pix</div>
                <ul style={{ listStyle:'none', display:'flex', flexDirection:'column', gap:10, marginBottom:24 }}>
                  {plan.features.map(f => (
                    <li key={f} style={{ display:'flex', gap:8, fontSize:13, color:'var(--text2)' }}>
                      <span style={{ color:'var(--green)', fontWeight:700, flexShrink:0 }}>✓</span>{f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => subscribe(plan.id)}
                  disabled={generatingPix !== null || (isActive && currentPlan === plan.id)}
                  className={plan.featured ? 'btn-primary' : 'btn-outline'}
                  style={{ width:'100%', justifyContent:'center', fontSize:15 }}
                >
                  {generatingPix === plan.id ? <><span className="spinner" />Gerando Pix...</> :
                   isActive && currentPlan === plan.id ? '✓ Plano atual' :
                   `Assinar via Pix →`}
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        /* Payment QR Code */
        <div className="card" style={{ maxWidth:520, margin:'0 auto', textAlign:'center' }}>
          <div style={{ fontSize:42, marginBottom:12 }}>💳</div>
          <h3 style={{ fontFamily:'Syne', fontSize:20, fontWeight:700, marginBottom:4 }}>
            Pague R$ {pixData.price.toFixed(2).replace('.',',')} via Pix
          </h3>
          <p style={{ fontSize:14, color:'var(--text2)', marginBottom:20 }}>
            Plano {pixData.plan === 'premium' ? 'Premium' : 'Básico'} • Pagamento único mensal
          </p>

          {pixData.demo && (
            <div className="alert alert-warning" style={{ textAlign:'left', marginBottom:16 }}>
              ⚠️ Modo demonstração. Configure a API Key do PixGo em Pagamentos para cobranças reais.
            </div>
          )}

          <div style={{ background:'white', borderRadius:12, padding:16, marginBottom:16, wordBreak:'break-all', fontSize:11, color:'#333', fontFamily:'monospace', lineHeight:1.5 }}>
            {pixData.pixCode}
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            <button onClick={() => { navigator.clipboard.writeText(pixData.pixCode); toast.success('Código Pix copiado!') }}
              className="btn-primary" style={{ justifyContent:'center', fontSize:15 }}>
              📋 Copiar Código Pix
            </button>
            <button onClick={confirmPayment} style={{
              background:'transparent', border:'1px solid var(--green-border2)', color:'var(--green)',
              padding:'12px 24px', borderRadius:10, cursor:'pointer', fontSize:14, fontWeight:600, fontFamily:'inherit'
            }}>
              ✅ Já paguei — Ativar plano
            </button>
            <button onClick={() => setPixData(null)} className="btn-ghost" style={{ justifyContent:'center' }}>
              Cancelar
            </button>
          </div>
          <p style={{ fontSize:11, color:'var(--text3)', marginTop:12 }}>O Pix expira em 20 minutos. Após o pagamento, clique em "Já paguei".</p>
        </div>
      )}
    </div>
  )
}
