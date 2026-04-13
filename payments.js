// ═══════════════════════════════════════════════════════════════
// PatoZap – Integrações de Pagamento
// PixGo · Abacate Pay · Cakto · Mercado Pago
// ═══════════════════════════════════════════════════════════════

// ─── PIXGO ───────────────────────────────────────────────────────
export async function pixgoCreatePayment({ apiKey, amount, description, customerName, customerCpf }) {
  const res = await fetch('https://pixgo.org/api/v1/payments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      amount: Math.round(amount * 100),           // centavos
      description,
      customer: { name: customerName, cpf: customerCpf },
      expiration: 1200                             // 20 minutos
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || `PixGo erro ${res.status}`)
  }
  return res.json()
  // Retorna: { id, pixCode, qrCodeBase64, expiresAt, status }
}

export async function pixgoCheckPayment({ apiKey, paymentId }) {
  const res = await fetch(`https://pixgo.org/api/v1/payments/${paymentId}`, {
    headers: { 'Authorization': `Bearer ${apiKey}` }
  })
  if (!res.ok) throw new Error(`PixGo check erro ${res.status}`)
  return res.json()
  // Retorna: { id, status: 'pending'|'completed'|'expired', paidAt }
}

// ─── ABACATE PAY ─────────────────────────────────────────────────
export async function abacatePayCreateCharge({ apiKey, amount, description, customerId }) {
  const res = await fetch('https://api.abacatepay.com/v1/billing/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      frequency: 'ONE_TIME',
      methods: ['PIX'],
      products: [{ externalId: 'patozap-plan', name: description, quantity: 1, price: Math.round(amount * 100) }],
      returnUrl: window.location.origin + '/dashboard/payments',
      completionUrl: window.location.origin + '/dashboard/plan',
      customer: { taxId: customerId || '00000000000', name: 'PatoZap User', email: 'user@patozap.com', cellphone: '11999999999' }
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `AbacatePay erro ${res.status}`)
  }
  return res.json()
  // Retorna: { data: { id, url, status, ... } }
}

export async function abacatePayCheckCharge({ apiKey, billingId }) {
  const res = await fetch(`https://api.abacatepay.com/v1/billing/${billingId}`, {
    headers: { 'Authorization': `Bearer ${apiKey}` }
  })
  if (!res.ok) throw new Error(`AbacatePay check erro ${res.status}`)
  return res.json()
}

// ─── CAKTO ────────────────────────────────────────────────────────
export async function caktoCreatePixPayment({ apiKey, amount, description, email, name, cpf }) {
  const res = await fetch('https://api.cakto.com.br/payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      amount: Math.round(amount * 100),
      payment_method: 'pix',
      description,
      customer: { name, email, document: cpf }
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || `Cakto erro ${res.status}`)
  }
  return res.json()
  // Retorna: { id, pix_qr_code, pix_qr_code_base64, status, expires_at }
}

export async function caktoCheckPayment({ apiKey, paymentId }) {
  const res = await fetch(`https://api.cakto.com.br/payment/${paymentId}`, {
    headers: { 'Authorization': `Bearer ${apiKey}` }
  })
  if (!res.ok) throw new Error(`Cakto check erro ${res.status}`)
  return res.json()
}

// ─── MERCADO PAGO ────────────────────────────────────────────────
export async function mpCreatePixPayment({ accessToken, amount, description, payerEmail, payerCpf, payerName }) {
  const res = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
      'X-Idempotency-Key': `patozap-${Date.now()}-${Math.random().toString(36).slice(2)}`
    },
    body: JSON.stringify({
      transaction_amount: amount,
      description,
      payment_method_id: 'pix',
      payer: {
        email: payerEmail || 'payer@patozap.com',
        first_name: payerName?.split(' ')[0] || 'Usuário',
        last_name: payerName?.split(' ').slice(1).join(' ') || 'PatoZap',
        identification: { type: 'CPF', number: payerCpf?.replace(/\D/g,'') || '00000000000' }
      }
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || err.error || `Mercado Pago erro ${res.status}`)
  }
  const data = await res.json()
  return {
    id: String(data.id),
    pixCode: data.point_of_interaction?.transaction_data?.qr_code,
    qrCodeBase64: data.point_of_interaction?.transaction_data?.qr_code_base64,
    status: data.status,
    expiresAt: data.date_of_expiration,
    ticketUrl: data.point_of_interaction?.transaction_data?.ticket_url
  }
}

export async function mpCheckPayment({ accessToken, paymentId }) {
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { 'Authorization': `Bearer ${accessToken}` }
  })
  if (!res.ok) throw new Error(`Mercado Pago check erro ${res.status}`)
  const data = await res.json()
  return {
    id: String(data.id),
    status: data.status,         // 'pending' | 'approved' | 'rejected'
    statusDetail: data.status_detail,
    paidAt: data.date_approved
  }
}

export async function mpGetAccountInfo(accessToken) {
  const res = await fetch('https://api.mercadopago.com/v1/account/settlement_report/config', {
    headers: { 'Authorization': `Bearer ${accessToken}` }
  })
  // fallback: tenta endpoint de users
  const r2 = await fetch('https://api.mercadopago.com/users/me', {
    headers: { 'Authorization': `Bearer ${accessToken}` }
  })
  if (!r2.ok) throw new Error('Token do Mercado Pago inválido')
  return r2.json()
  // Retorna: { id, email, first_name, last_name, site_id }
}

// ─── GATEWAY UNIFICADO ───────────────────────────────────────────
// Usa o provider configurado pelo usuário
export async function createPayment({ profile, amount, description, payerEmail, payerName, payerCpf }) {
  const provider = profile.default_payment_provider || 'pixgo'

  switch (provider) {
    case 'pixgo':
      if (!profile.pixgo_api_key) throw new Error('Configure a API Key do PixGo')
      return pixgoCreatePayment({ apiKey: profile.pixgo_api_key, amount, description, customerName: payerName, customerCpf: payerCpf })

    case 'abacatepay':
      if (!profile.abacatepay_api_key) throw new Error('Configure a API Key do Abacate Pay')
      return abacatePayCreateCharge({ apiKey: profile.abacatepay_api_key, amount, description, customerId: payerCpf })

    case 'cakto':
      if (!profile.cakto_api_key) throw new Error('Configure a API Key do Cakto')
      return caktoCreatePixPayment({ apiKey: profile.cakto_api_key, amount, description, email: payerEmail, name: payerName, cpf: payerCpf })

    case 'mercadopago':
      if (!profile.mercadopago_token) throw new Error('Configure o Access Token do Mercado Pago')
      return mpCreatePixPayment({ accessToken: profile.mercadopago_token, amount, description, payerEmail, payerName, payerCpf })

    default:
      throw new Error('Provider de pagamento não suportado: ' + provider)
  }
}

export async function checkPayment({ profile, provider, paymentId }) {
  switch (provider || profile.default_payment_provider) {
    case 'pixgo':
      return pixgoCheckPayment({ apiKey: profile.pixgo_api_key, paymentId })
    case 'abacatepay':
      return abacatePayCheckCharge({ apiKey: profile.abacatepay_api_key, billingId: paymentId })
    case 'cakto':
      return caktoCheckPayment({ apiKey: profile.cakto_api_key, paymentId })
    case 'mercadopago':
      return mpCheckPayment({ accessToken: profile.mercadopago_token, paymentId })
    default:
      throw new Error('Provider desconhecido')
  }
}

// ─── NORMALIZE STATUS ────────────────────────────────────────────
export function normalizeStatus(provider, rawStatus) {
  const map = {
    pixgo:       { completed: 'paid', pending: 'pending', expired: 'expired' },
    abacatepay:  { PAID: 'paid', PENDING: 'pending', EXPIRED: 'expired' },
    cakto:       { paid: 'paid', pending: 'pending', expired: 'expired' },
    mercadopago: { approved: 'paid', pending: 'pending', rejected: 'failed' }
  }
  return map[provider]?.[rawStatus] || rawStatus
}
