// ═══════════════════════════════════════════════════════════════
// PatoZap – Integrações WhatsApp
// Green API · Z-API · QR Code (WhatsApp Web)
// ═══════════════════════════════════════════════════════════════

// ─── GREEN API ───────────────────────────────────────────────────
export const GreenAPI = {
  base: (instanceId, token) => `https://api.green-api.com/waInstance${instanceId}`,

  async getState({ instanceId, token }) {
    const res = await fetch(`${this.base(instanceId, token)}/getStateInstance/${token}`)
    if (!res.ok) throw new Error(`Green API erro ${res.status}`)
    return res.json()
    // Retorna: { stateInstance: 'authorized'|'notAuthorized'|'blocked' }
  },

  async getQR({ instanceId, token }) {
    const res = await fetch(`${this.base(instanceId, token)}/qr/${token}`)
    if (!res.ok) throw new Error(`Green API QR erro ${res.status}`)
    return res.json()
    // Retorna: { type: 'qrCode'|'alreadyLogged', message: base64_image }
  },

  async sendMessage({ instanceId, token, chatId, message }) {
    const res = await fetch(`${this.base(instanceId, token)}/sendMessage/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId: chatId.includes('@') ? chatId : `${chatId}@c.us`, message })
    })
    if (!res.ok) throw new Error(`Green API send erro ${res.status}`)
    return res.json()
    // Retorna: { idMessage: '...' }
  },

  async sendFileByUrl({ instanceId, token, chatId, urlFile, fileName, caption }) {
    const res = await fetch(`${this.base(instanceId, token)}/sendFileByUrl/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId: chatId.includes('@') ? chatId : `${chatId}@c.us`, urlFile, fileName, caption: caption || '' })
    })
    if (!res.ok) throw new Error(`Green API sendFile erro ${res.status}`)
    return res.json()
  },

  async receiveNotification({ instanceId, token }) {
    const res = await fetch(`${this.base(instanceId, token)}/receiveNotification/${token}`)
    if (!res.ok) throw new Error(`Green API receive erro ${res.status}`)
    return res.json()
    // Retorna: { receiptId, body: { typeWebhook, messageData, ... } } | null
  },

  async deleteNotification({ instanceId, token, receiptId }) {
    const res = await fetch(`${this.base(instanceId, token)}/deleteNotification/${token}/${receiptId}`, {
      method: 'DELETE'
    })
    return res.ok
  },

  async getChats({ instanceId, token }) {
    const res = await fetch(`${this.base(instanceId, token)}/getChats/${token}`)
    if (!res.ok) throw new Error(`Green API getChats erro ${res.status}`)
    return res.json()
  },

  async logout({ instanceId, token }) {
    const res = await fetch(`${this.base(instanceId, token)}/logout/${token}`, { method: 'POST' })
    return res.ok
  },

  parseIncomingMessage(notification) {
    const body = notification?.body
    if (!body) return null
    if (body.typeWebhook !== 'incomingMessageReceived') return null
    const msg = body.messageData
    return {
      from: body.senderData?.chatId,
      fromName: body.senderData?.senderName || body.senderData?.chatId,
      text: msg?.textMessageData?.textMessage || msg?.extendedTextMessageData?.text || '[mídia]',
      type: msg?.typeMessage,
      timestamp: body.timestamp
    }
  }
}

// ─── Z-API ───────────────────────────────────────────────────────
export const ZAPI = {
  base: (instanceId, token) => `https://api.z-api.io/instances/${instanceId}/token/${token}`,

  async getStatus({ instanceId, token }) {
    const res = await fetch(`${this.base(instanceId, token)}/status`)
    if (!res.ok) throw new Error(`Z-API status erro ${res.status}`)
    return res.json()
    // Retorna: { connected: bool, smartphoneConnected: bool, session: string }
  },

  async getQR({ instanceId, token }) {
    const res = await fetch(`${this.base(instanceId, token)}/qr-code/image`)
    if (!res.ok) throw new Error(`Z-API QR erro ${res.status}`)
    return res.json()
    // Retorna: { value: base64_qr }
  },

  async sendMessage({ instanceId, token, phone, message }) {
    const cleanPhone = phone.replace(/\D/g, '').replace(/^55/, '')
    const res = await fetch(`${this.base(instanceId, token)}/send-text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'client-token': token },
      body: JSON.stringify({ phone: `55${cleanPhone}`, message })
    })
    if (!res.ok) throw new Error(`Z-API send erro ${res.status}`)
    return res.json()
    // Retorna: { zaapId: '...', messageId: '...' }
  },

  async sendAudio({ instanceId, token, phone, audio }) {
    // audio: base64 ou URL do arquivo .mp3/.ogg
    const cleanPhone = phone.replace(/\D/g, '').replace(/^55/, '')
    const res = await fetch(`${this.base(instanceId, token)}/send-audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'client-token': token },
      body: JSON.stringify({ phone: `55${cleanPhone}`, audio })
    })
    if (!res.ok) throw new Error(`Z-API sendAudio erro ${res.status}`)
    return res.json()
  },

  async sendImage({ instanceId, token, phone, image, caption }) {
    const cleanPhone = phone.replace(/\D/g, '').replace(/^55/, '')
    const res = await fetch(`${this.base(instanceId, token)}/send-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'client-token': token },
      body: JSON.stringify({ phone: `55${cleanPhone}`, image, caption })
    })
    if (!res.ok) throw new Error(`Z-API sendImage erro ${res.status}`)
    return res.json()
  },

  async getChats({ instanceId, token, pageSize = 30 }) {
    const res = await fetch(`${this.base(instanceId, token)}/chats?pageSize=${pageSize}`, {
      headers: { 'client-token': token }
    })
    if (!res.ok) throw new Error(`Z-API getChats erro ${res.status}`)
    return res.json()
  },

  async disconnect({ instanceId, token }) {
    const res = await fetch(`${this.base(instanceId, token)}/disconnect`, {
      method: 'POST',
      headers: { 'client-token': token }
    })
    return res.ok
  },

  parseWebhook(payload) {
    // Z-API webhook payload normalization
    if (!payload) return null
    return {
      from: payload.phone,
      fromName: payload.senderName || payload.phone,
      text: payload.text?.message || payload.audio?.audioUrl || '[mídia]',
      type: payload.type,          // 'ReceivedCallback'
      mediaType: payload.text ? 'text' : payload.audio ? 'audio' : 'other',
      timestamp: payload.momment
    }
  }
}

// ─── GATEWAY UNIFICADO ───────────────────────────────────────────
export async function sendWhatsAppMessage({ profile, to, text }) {
  const { whatsapp_provider, whatsapp_instance, whatsapp_token } = profile
  if (!whatsapp_connected(profile)) throw new Error('WhatsApp não está conectado')

  switch (whatsapp_provider) {
    case 'greenapi':
      return GreenAPI.sendMessage({ instanceId: whatsapp_instance, token: whatsapp_token, chatId: to, message: text })

    case 'zapi':
      return ZAPI.sendMessage({ instanceId: whatsapp_instance, token: whatsapp_token, phone: to, message: text })

    default:
      throw new Error('Provider WhatsApp não configurado: ' + whatsapp_provider)
  }
}

export async function getWhatsAppStatus(profile) {
  const { whatsapp_provider, whatsapp_instance, whatsapp_token } = profile
  if (!whatsapp_instance || !whatsapp_token) return { connected: false }

  try {
    switch (whatsapp_provider) {
      case 'greenapi': {
        const data = await GreenAPI.getState({ instanceId: whatsapp_instance, token: whatsapp_token })
        return { connected: data.stateInstance === 'authorized', state: data.stateInstance }
      }
      case 'zapi': {
        const data = await ZAPI.getStatus({ instanceId: whatsapp_instance, token: whatsapp_token })
        return { connected: data.connected, smartphoneConnected: data.smartphoneConnected }
      }
      default:
        return { connected: false }
    }
  } catch {
    return { connected: false, error: true }
  }
}

export async function getWhatsAppQR(profile) {
  const { whatsapp_provider, whatsapp_instance, whatsapp_token } = profile
  switch (whatsapp_provider) {
    case 'greenapi':
      return GreenAPI.getQR({ instanceId: whatsapp_instance, token: whatsapp_token })
    case 'zapi':
      return ZAPI.getQR({ instanceId: whatsapp_instance, token: whatsapp_token })
    default:
      throw new Error('Provider não suporta QR via API')
  }
}

// ─── POLLING: busca novas mensagens via Green API ─────────────────
export async function pollGreenAPIMessages({ instanceId, token, onMessage }) {
  const notification = await GreenAPI.receiveNotification({ instanceId, token })
  if (!notification) return false

  const msg = GreenAPI.parseIncomingMessage(notification)
  if (msg) await onMessage(msg)

  await GreenAPI.deleteNotification({ instanceId, token, receiptId: notification.receiptId })
  return true
}

// ─── HELPERS ─────────────────────────────────────────────────────
export function whatsapp_connected(profile) {
  return profile?.whatsapp_connected === true
}

export function formatPhone(number) {
  const clean = (number || '').replace(/\D/g, '')
  if (clean.startsWith('55') && clean.length >= 12) {
    const ddd = clean.slice(2, 4)
    const num = clean.slice(4)
    return `+55 (${ddd}) ${num.slice(0, 5)}-${num.slice(5)}`
  }
  return number
}

export function phoneToWhatsAppId(number) {
  const clean = (number || '').replace(/\D/g, '')
  if (!clean.startsWith('55')) return `55${clean}@c.us`
  return `${clean}@c.us`
}
