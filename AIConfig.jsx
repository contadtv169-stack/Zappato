import { useState } from 'react'
import { useStore } from '../../lib/store'
import { updateProfile } from '../../lib/supabase'
import { getAIReply, elevenLabsGetVoices, elevenLabsGetUserInfo, elevenLabsTextToSpeech, GROQ_MODELS, ELEVENLABS_VOICES_PT } from '../../lib/ai'
import toast from 'react-hot-toast'

const PROVIDERS = [
  { id:'openai',    icon:'🧠', name:'OpenAI',    models:['gpt-4o','gpt-4o-mini','gpt-3.5-turbo'], keyField:'ai_api_key', keyPlaceholder:'sk-proj-...' },
  { id:'anthropic', icon:'🤖', name:'Anthropic', models:['claude-opus-4-6','claude-sonnet-4-6','claude-haiku-4-5-20251001'], keyField:'ai_api_key', keyPlaceholder:'sk-ant-...' },
  { id:'groq',      icon:'⚡', name:'Groq',      models: GROQ_MODELS.map(m=>m.id), keyField:'groq_api_key', keyPlaceholder:'gsk_...' },
]

const PROMPT_TEMPLATES = [
  { name:'🛒 E-commerce',  desc:'Loja online', prompt:'Você é um atendente virtual de uma loja online. Ajude os clientes com dúvidas sobre produtos, pedidos, prazos de entrega e devoluções. Seja simpático e tente resolver o problema. Se não souber, informe que um atendente humano irá ajudar.' },
  { name:'🏥 Clínica',     desc:'Saúde / Médico', prompt:'Você é a recepcionista virtual de uma clínica. Auxilie pacientes com agendamentos e informações sobre consultas. Seja gentil e empático. Para emergências, oriente a ligar 192 (SAMU) ou ir ao pronto-socorro.' },
  { name:'🍕 Restaurante', desc:'Delivery / Pedidos', prompt:'Você é o atendente de um restaurante. Ajude clientes com cardápio, preços, tempo de entrega e pedidos. Seja simpático e estimule o cliente. Informe formas de pagamento.' },
  { name:'🏠 Imobiliária', desc:'Imóveis / Corretora', prompt:'Você é assistente de uma imobiliária. Ajude interessados com informações sobre imóveis, valores e agendamento de visitas. Capture o interesse do cliente e agende visitas.' },
]

export default function AIConfig() {
  const { user, profile, setProfile } = useStore()
  const [tab, setTab] = useState('providers')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testMsg, setTestMsg] = useState('')
  const [testResp, setTestResp] = useState(null)

  const [aiProvider, setAIProvider]   = useState(profile?.ai_provider || 'openai')
  const [aiApiKey, setAiApiKey]       = useState(profile?.ai_api_key || '')
  const [groqKey, setGroqKey]         = useState(profile?.groq_api_key || '')
  const [aiModel, setAiModel]         = useState(profile?.ai_model || '')
  const [autoReply, setAutoReply]     = useState(profile?.ai_auto_reply ?? false)
  const [systemPrompt, setSystemPrompt] = useState(profile?.ai_system_prompt || DEFAULT_PROMPT)

  const [elKey, setElKey]             = useState(profile?.elevenlabs_api_key || '')
  const [elVoiceId, setElVoiceId]     = useState(profile?.elevenlabs_voice_id || 'EXAVITQu4vr4xnSDxMaL')
  const [voices, setVoices]           = useState([])
  const [loadingVoices, setLoadingVoices] = useState(false)
  const [voiceEnabled, setVoiceEnabled]   = useState(profile?.ai_voice_enabled ?? false)
  const [elUserInfo, setElUserInfo]   = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  const currentProvider = PROVIDERS.find(p => p.id === aiProvider)
  const activeKey = aiProvider === 'groq' ? groqKey : aiApiKey
  const isConfigured = !!activeKey

  async function save() {
    setSaving(true)
    try {
      const updated = await updateProfile(user.id, {
        ai_provider: aiProvider, ai_api_key: aiApiKey, groq_api_key: groqKey,
        ai_model: aiModel, ai_auto_reply: autoReply, ai_system_prompt: systemPrompt,
        elevenlabs_api_key: elKey, elevenlabs_voice_id: elVoiceId, ai_voice_enabled: voiceEnabled
      })
      setProfile(updated)
      toast.success('Configurações de IA salvas! ✅')
    } catch (e) { toast.error(e.message) }
    finally { setSaving(false) }
  }

  async function testAI() {
    const msg = testMsg || 'Olá! Faça um breve teste de atendimento ao cliente.'
    setTesting(true); setTestResp(null)
    try {
      const fakeProfile = { ...profile, ai_provider: aiProvider, ai_api_key: aiApiKey, groq_api_key: groqKey, ai_model: aiModel, ai_system_prompt: systemPrompt }
      const { text } = await getAIReply({ profile: fakeProfile, messages: [{ role:'user', content: msg }] })
      setTestResp({ text, ok: true })
      toast.success('IA respondeu! ✅')
    } catch (e) {
      setTestResp({ text: e.message, ok: false })
      toast.error(e.message)
    } finally { setTesting(false) }
  }

  async function loadVoices() {
    if (!elKey) return toast.error('Insira a API Key do ElevenLabs')
    setLoadingVoices(true)
    try {
      const [v, info] = await Promise.all([elevenLabsGetVoices(elKey), elevenLabsGetUserInfo(elKey)])
      setVoices(v); setElUserInfo(info)
      toast.success(`${v.length} vozes carregadas!`)
    } catch (e) { toast.error(e.message) }
    finally { setLoadingVoices(false) }
  }

  async function previewVoice() {
    if (!elKey) return toast.error('Insira a API Key')
    setPreviewLoading(true)
    try {
      const url = await elevenLabsTextToSpeech({ apiKey: elKey, text: 'Olá! Eu sou seu assistente virtual do PatoZap. Como posso te ajudar hoje?', voiceId: elVoiceId })
      new Audio(url).play()
      toast.success('Reproduzindo prévia!')
    } catch (e) { toast.error(e.message) }
    finally { setPreviewLoading(false) }
  }

  return (
    <div>
      {/* Status */}
      <div className="card" style={{ marginBottom:20, borderColor: isConfigured ? 'var(--green-border)' : 'var(--border)', background: isConfigured ? 'rgba(0,217,126,0.04)' : 'var(--dark3)', display:'flex', alignItems:'center', gap:14, flexWrap:'wrap' }}>
        <span style={{ fontSize:32 }}>🤖</span>
        <div style={{ flex:1 }}>
          <div style={{ fontFamily:'Syne', fontSize:15, fontWeight:700 }}>{isConfigured ? `IA Ativa — ${currentProvider?.name}` : 'IA não configurada'}</div>
          <div style={{ fontSize:13, color:'var(--text2)' }}>{isConfigured ? `${aiModel || 'padrão'} • Auto: ${autoReply?'sim':'não'} • Voz: ${voiceEnabled?'ativa':'off'}` : 'Configure abaixo'}</div>
        </div>
        <button onClick={save} disabled={saving} className="btn-primary" style={{ fontSize:13, padding:'9px 20px' }}>
          {saving ? <><span className="spinner" />Salvando...</> : '💾 Salvar tudo'}
        </button>
      </div>

      {/* Tab bar */}
      <div style={{ display:'flex', gap:4, marginBottom:20, background:'var(--dark4)', borderRadius:12, padding:4 }}>
        {[['providers','🧠 Provedores'],['elevenlabs','🎙️ ElevenLabs'],['prompts','📝 Prompts'],['test','🧪 Testar']].map(([t,l]) => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex:1, padding:'9px 6px', borderRadius:9, border:'none', cursor:'pointer', fontSize:13, fontWeight:600,
            fontFamily:'inherit', transition:'all .15s', whiteSpace:'nowrap',
            background: tab===t ? 'var(--dark2)' : 'transparent',
            color: tab===t ? 'var(--green)' : 'var(--text3)'
          }}>{l}</button>
        ))}
      </div>

      {/* ── PROVIDERS ─────────────────────────── */}
      {tab === 'providers' && (
        <div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:12, marginBottom:20 }}>
            {PROVIDERS.map(p => (
              <div key={p.id} onClick={() => setAIProvider(p.id)} className="card" style={{ cursor:'pointer', padding:16, transition:'all .2s', borderColor: aiProvider===p.id?'var(--green)':'var(--border)', background: aiProvider===p.id?'rgba(0,217,126,0.05)':'var(--dark3)' }}>
                <div style={{ fontSize:28, marginBottom:6 }}>{p.icon}</div>
                <div style={{ fontFamily:'Syne', fontWeight:700, fontSize:14 }}>{p.name}</div>
                {p.id === 'groq' && <div style={{ fontSize:10, color:'var(--green)', marginTop:2 }}>GRATUITO ✓</div>}
                {aiProvider===p.id && <div style={{ fontSize:10, color:'var(--green)', fontWeight:700, marginTop:2 }}>SELECIONADO</div>}
              </div>
            ))}
          </div>

          <div className="card" style={{ marginBottom:16 }}>
            <h3 style={{ fontFamily:'Syne', fontSize:15, fontWeight:700, marginBottom:14 }}>{currentProvider?.icon} {currentProvider?.name}</h3>
            <div className="form-group">
              <label className="form-label">API Key</label>
              <input className="form-input" type="password" placeholder={currentProvider?.keyPlaceholder}
                value={aiProvider==='groq' ? groqKey : aiApiKey}
                onChange={e => aiProvider==='groq' ? setGroqKey(e.target.value) : setAiApiKey(e.target.value)} />
              <p style={{ fontSize:11, color:'var(--text3)', marginTop:5 }}>
                {aiProvider==='openai' && <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" style={{ color:'var(--green)' }}>→ platform.openai.com/api-keys</a>}
                {aiProvider==='anthropic' && <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" style={{ color:'var(--green)' }}>→ console.anthropic.com</a>}
                {aiProvider==='groq' && <><a href="https://console.groq.com" target="_blank" rel="noreferrer" style={{ color:'var(--green)' }}>→ console.groq.com</a> — Totalmente gratuito! 🚀</>}
              </p>
            </div>
            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Modelo</label>
              <select className="form-input" value={aiModel} onChange={e=>setAiModel(e.target.value)}>
                {(aiProvider==='groq' ? GROQ_MODELS : currentProvider?.models?.map(id=>({id,label:id}))||[]).map(m => (
                  <option key={m.id||m} value={m.id||m}>{m.label||m.id||m}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontFamily:'Syne', fontSize:15, fontWeight:700, marginBottom:14 }}>Modo de atendimento</h3>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              {[{v:false,icon:'👤',t:'Manual',d:'Você responde. IA sugere.'},{v:true,icon:'🤖',t:'Automático',d:'IA responde sozinha.'}].map(m => (
                <div key={m.t} onClick={() => setAutoReply(m.v)} style={{ padding:14, borderRadius:12, border:'1px solid '+(autoReply===m.v?'var(--green)':'var(--border)'), background: autoReply===m.v?'rgba(0,217,126,0.06)':'transparent', cursor:'pointer', transition:'all .15s' }}>
                  <div style={{ fontSize:22, marginBottom:6 }}>{m.icon}</div>
                  <div style={{ fontWeight:600, fontSize:13, color: autoReply===m.v?'var(--green)':'var(--text)' }}>{m.t}</div>
                  <div style={{ fontSize:12, color:'var(--text3)', marginTop:2 }}>{m.d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── ELEVENLABS ────────────────────────── */}
      {tab === 'elevenlabs' && (
        <div>
          <div className="card" style={{ marginBottom:16 }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <span style={{ fontSize:28 }}>🎙️</span>
                <div>
                  <div style={{ fontFamily:'Syne', fontSize:15, fontWeight:700 }}>ElevenLabs — Voz com IA</div>
                  <div style={{ fontSize:12, color:'var(--text2)' }}>Converta respostas em áudio para WhatsApp</div>
                </div>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ fontSize:12, color:'var(--text3)' }}>{voiceEnabled?'Ativo':'Off'}</span>
                <div onClick={() => setVoiceEnabled(!voiceEnabled)} style={{ width:42, height:22, borderRadius:11, cursor:'pointer', transition:'all .3s', position:'relative', background: voiceEnabled?'var(--green)':'var(--dark4)', border:'1px solid var(--border)' }}>
                  <div style={{ position:'absolute', top:2, left: voiceEnabled?18:2, width:16, height:16, borderRadius:'50%', background:'white', transition:'left .2s' }} />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">API Key ElevenLabs</label>
              <div style={{ display:'flex', gap:10 }}>
                <input className="form-input" type="password" placeholder="sk_..." value={elKey} onChange={e=>setElKey(e.target.value)} style={{ flex:1 }} />
                <button onClick={loadVoices} disabled={loadingVoices} className="btn-outline" style={{ fontSize:12, flexShrink:0 }}>
                  {loadingVoices ? <><span className="spinner" />...</> : '🔄 Vozes'}
                </button>
              </div>
              <p style={{ fontSize:11, color:'var(--text3)', marginTop:5 }}><a href="https://elevenlabs.io" target="_blank" rel="noreferrer" style={{ color:'var(--green)' }}>elevenlabs.io</a> — 10.000 chars/mês grátis</p>
            </div>

            {elUserInfo && (
              <div className="alert alert-success" style={{ marginBottom:14, fontSize:12 }}>
                ✅ {elUserInfo.first_name} • {(elUserInfo.subscription?.character_count||0).toLocaleString()} / {(elUserInfo.subscription?.character_limit||10000).toLocaleString()} chars usados
              </div>
            )}

            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Voz</label>
              <div style={{ display:'flex', gap:10 }}>
                <select className="form-input" value={elVoiceId} onChange={e=>setElVoiceId(e.target.value)} style={{ flex:1 }}>
                  {(voices.length > 0 ? voices.map(v=>({id:v.id,name:v.name})) : ELEVENLABS_VOICES_PT).map(v => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
                <button onClick={previewVoice} disabled={previewLoading} className="btn-outline" style={{ fontSize:12, flexShrink:0 }}>
                  {previewLoading ? <span className="spinner" /> : '▶ Ouvir'}
                </button>
              </div>
            </div>
          </div>

          {voices.length > 0 && (
            <div className="card">
              <h3 style={{ fontFamily:'Syne', fontSize:14, fontWeight:700, marginBottom:12 }}>Todas as vozes</h3>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:8 }}>
                {voices.slice(0,24).map(v => (
                  <div key={v.id} onClick={() => setElVoiceId(v.id)} style={{ padding:'10px 12px', borderRadius:9, cursor:'pointer', border:'1px solid '+(elVoiceId===v.id?'var(--green)':'var(--border)'), background: elVoiceId===v.id?'rgba(0,217,126,0.08)':'var(--dark4)', transition:'all .15s' }}>
                    <div style={{ fontSize:12, fontWeight:600, color: elVoiceId===v.id?'var(--green)':'var(--text)' }}>{v.name}</div>
                    <div style={{ fontSize:10, color:'var(--text3)', marginTop:2 }}>{v.category||'Gerada'}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── PROMPTS ───────────────────────────── */}
      {tab === 'prompts' && (
        <div>
          <div className="card" style={{ marginBottom:16 }}>
            <h3 style={{ fontFamily:'Syne', fontSize:15, fontWeight:700, marginBottom:6 }}>Prompt do Sistema</h3>
            <p style={{ fontSize:13, color:'var(--text2)', marginBottom:12 }}>Define personalidade e comportamento da IA.</p>
            <textarea className="form-input" rows={8} value={systemPrompt} onChange={e=>setSystemPrompt(e.target.value)} style={{ resize:'vertical', fontSize:13 }} />
          </div>
          <div className="card">
            <h3 style={{ fontFamily:'Syne', fontSize:14, fontWeight:700, marginBottom:12 }}>Templates prontos</h3>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {PROMPT_TEMPLATES.map((t,i) => (
                <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, padding:'10px 0', borderBottom: i<PROMPT_TEMPLATES.length-1?'1px solid var(--border)':'none' }}>
                  <div>
                    <div style={{ fontSize:14, fontWeight:600 }}>{t.name}</div>
                    <div style={{ fontSize:12, color:'var(--text3)' }}>{t.desc}</div>
                  </div>
                  <button onClick={() => { setSystemPrompt(t.prompt); toast.success('Template aplicado!') }} style={{ fontSize:12, color:'var(--green)', background:'var(--green-light)', border:'1px solid var(--border)', padding:'6px 14px', borderRadius:8, cursor:'pointer', flexShrink:0, fontFamily:'inherit' }}>Usar</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TEST ──────────────────────────────── */}
      {tab === 'test' && (
        <div>
          <div className="card" style={{ marginBottom:16 }}>
            <h3 style={{ fontFamily:'Syne', fontSize:15, fontWeight:700, marginBottom:14 }}>Testar IA agora</h3>
            <div style={{ display:'flex', gap:10, marginBottom:16 }}>
              <input className="form-input" placeholder="Digite uma mensagem de teste..." value={testMsg} onChange={e=>setTestMsg(e.target.value)} onKeyDown={e=>e.key==='Enter'&&testAI()} style={{ flex:1 }} />
              <button onClick={testAI} disabled={testing||!isConfigured} className="btn-primary" style={{ flexShrink:0 }}>
                {testing ? <><span className="spinner" />...</> : '▶ Testar'}
              </button>
            </div>

            {!isConfigured && <div className="alert alert-error">⚠️ Configure sua API Key na aba Provedores primeiro</div>}

            {testResp && (
              <div style={{ padding:16, background: testResp.ok?'rgba(0,217,126,0.06)':'rgba(255,80,80,0.06)', border:'1px solid '+(testResp.ok?'var(--green-border)':'rgba(255,80,80,0.2)'), borderRadius:12 }}>
                <div style={{ fontSize:11, color: testResp.ok?'var(--green)':'#ff8080', fontWeight:700, marginBottom:8 }}>{testResp.ok?'✅ IA RESPONDEU:':'❌ ERRO:'}</div>
                <p style={{ fontSize:14, lineHeight:1.7, color: testResp.ok?'var(--text)':'#ff8080' }}>{testResp.text}</p>
                {testResp.ok && voiceEnabled && elKey && (
                  <button onClick={async()=>{ const u=await elevenLabsTextToSpeech({apiKey:elKey,text:testResp.text,voiceId:elVoiceId}); new Audio(u).play() }} className="btn-outline" style={{ marginTop:10, fontSize:12 }}>🔊 Ouvir em voz</button>
                )}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ fontFamily:'Syne', fontSize:14, fontWeight:700, marginBottom:10 }}>Mensagens de teste rápido</h3>
            <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
              {['Olá, tudo bem?','Qual o preço?','Vocês atendem finais de semana?','Quero fazer uma reclamação','Preciso de suporte técnico','Como funciona o produto?'].map(m => (
                <button key={m} onClick={() => setTestMsg(m)} style={{ fontSize:12, padding:'6px 12px', background:'var(--dark4)', border:'1px solid var(--border)', color:'var(--text2)', borderRadius:8, cursor:'pointer', fontFamily:'inherit' }}
                  onMouseEnter={e=>{e.target.style.color='var(--green)';e.target.style.borderColor='var(--green)'}}
                  onMouseLeave={e=>{e.target.style.color='var(--text2)';e.target.style.borderColor='var(--border)'}}>
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const DEFAULT_PROMPT = `Você é um assistente de atendimento ao cliente profissional e amigável.
Responda sempre em português brasileiro, de forma clara e objetiva.
Seja prestativo e resolva os problemas dos clientes com eficiência.
Limite suas respostas a no máximo 3 parágrafos curtos.`
