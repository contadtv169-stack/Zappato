// ═══════════════════════════════════════════════════════════════
// PatoZap – Integrações de IA
// OpenAI · Anthropic Claude · Groq · ElevenLabs
// ═══════════════════════════════════════════════════════════════

// ─── OPENAI ──────────────────────────────────────────────────────
export async function openaiChat({ apiKey, messages, systemPrompt, model = 'gpt-4o-mini' }) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt || DEFAULT_SYSTEM },
        ...messages
      ],
      max_tokens: 600,
      temperature: 0.7
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `OpenAI erro ${res.status}`)
  }
  const data = await res.json()
  return { text: data.choices[0].message.content, tokens: data.usage?.total_tokens }
}

export async function openaiListModels(apiKey) {
  const res = await fetch('https://api.openai.com/v1/models', {
    headers: { 'Authorization': `Bearer ${apiKey}` }
  })
  if (!res.ok) throw new Error('API Key da OpenAI inválida')
  const data = await res.json()
  return data.data.filter(m => m.id.startsWith('gpt')).map(m => m.id).sort()
}

// ─── ANTHROPIC CLAUDE ────────────────────────────────────────────
export async function anthropicChat({ apiKey, messages, systemPrompt, model = 'claude-haiku-4-5-20251001' }) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model,
      max_tokens: 600,
      system: systemPrompt || DEFAULT_SYSTEM,
      messages
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `Anthropic erro ${res.status}`)
  }
  const data = await res.json()
  return { text: data.content[0].text, tokens: data.usage?.input_tokens + data.usage?.output_tokens }
}

// ─── GROQ ────────────────────────────────────────────────────────
export async function groqChat({ apiKey, messages, systemPrompt, model = 'llama-3.3-70b-versatile' }) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt || DEFAULT_SYSTEM },
        ...messages
      ],
      max_tokens: 600,
      temperature: 0.7
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `Groq erro ${res.status}`)
  }
  const data = await res.json()
  return { text: data.choices[0].message.content, tokens: data.usage?.total_tokens }
}

export const GROQ_MODELS = [
  { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B (Recomendado)' },
  { id: 'llama-3.1-8b-instant',    label: 'Llama 3.1 8B (Rápido)' },
  { id: 'mixtral-8x7b-32768',      label: 'Mixtral 8x7B' },
  { id: 'gemma2-9b-it',            label: 'Gemma2 9B' },
]

export async function groqListModels(apiKey) {
  const res = await fetch('https://api.groq.com/openai/v1/models', {
    headers: { 'Authorization': `Bearer ${apiKey}` }
  })
  if (!res.ok) throw new Error('API Key do Groq inválida')
  const data = await res.json()
  return data.data.map(m => m.id)
}

// ─── ELEVENLABS TTS ──────────────────────────────────────────────
export async function elevenLabsTextToSpeech({ apiKey, text, voiceId = 'EXAVITQu4vr4xnSDxMaL', modelId = 'eleven_multilingual_v2' }) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'xi-api-key': apiKey },
    body: JSON.stringify({
      text,
      model_id: modelId,
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.0, use_speaker_boost: true }
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail?.message || `ElevenLabs erro ${res.status}`)
  }
  const blob = await res.blob()
  return URL.createObjectURL(blob)  // URL do áudio para reproduzir/enviar
}

export async function elevenLabsGetVoices(apiKey) {
  const res = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: { 'xi-api-key': apiKey }
  })
  if (!res.ok) throw new Error('API Key do ElevenLabs inválida')
  const data = await res.json()
  return data.voices.map(v => ({ id: v.voice_id, name: v.name, preview: v.preview_url, category: v.category }))
}

export async function elevenLabsGetUserInfo(apiKey) {
  const res = await fetch('https://api.elevenlabs.io/v1/user', {
    headers: { 'xi-api-key': apiKey }
  })
  if (!res.ok) throw new Error('API Key do ElevenLabs inválida')
  return res.json()
  // Retorna: { character_count, character_limit, xi_api_key, ... }
}

export const ELEVENLABS_VOICES_PT = [
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah (Feminino, EN)' },
  { id: 'TX3LPaxmHKxFdv7VOQHJ',  name: 'Liam (Masculino, EN)' },
  { id: 'pFZP5JQG7iQjIQuC4Bku',  name: 'Lily (Feminino, EN)' },
  { id: 'onwK4e9ZLuTAKqWW03F9',  name: 'Daniel (Masculino, EN)' },
  { id: 'XB0fDUnXU5powFXDhCwa',  name: 'Charlotte (Feminino, PT)' },
]

// ─── GATEWAY UNIFICADO DE IA ─────────────────────────────────────
export async function getAIReply({ profile, messages }) {
  const systemPrompt = profile.ai_system_prompt || DEFAULT_SYSTEM

  switch (profile.ai_provider) {
    case 'openai':
      if (!profile.ai_api_key) throw new Error('Configure a API Key da OpenAI')
      return openaiChat({ apiKey: profile.ai_api_key, messages, systemPrompt, model: profile.ai_model || 'gpt-4o-mini' })

    case 'anthropic':
      if (!profile.ai_api_key) throw new Error('Configure a API Key da Anthropic')
      return anthropicChat({ apiKey: profile.ai_api_key, messages, systemPrompt, model: profile.ai_model || 'claude-haiku-4-5-20251001' })

    case 'groq':
      if (!profile.groq_api_key) throw new Error('Configure a API Key do Groq')
      return groqChat({ apiKey: profile.groq_api_key, messages, systemPrompt, model: profile.ai_model || 'llama-3.3-70b-versatile' })

    default:
      throw new Error('Provedor de IA não configurado')
  }
}

// ─── AUDIO VIA ELEVENLABS ─────────────────────────────────────────
export async function textToVoice({ profile, text }) {
  if (!profile.elevenlabs_api_key) throw new Error('Configure a API Key do ElevenLabs')
  return elevenLabsTextToSpeech({
    apiKey: profile.elevenlabs_api_key,
    text,
    voiceId: profile.elevenlabs_voice_id || 'EXAVITQu4vr4xnSDxMaL'
  })
}

const DEFAULT_SYSTEM = `Você é um assistente de atendimento ao cliente profissional.
Responda sempre em português brasileiro, de forma amigável, clara e objetiva.
Seja prestativo e resolva os problemas dos clientes com eficiência.
Limite suas respostas a no máximo 3 parágrafos curtos.`
