# 🦆 PatoZap — Multi Atendimento WhatsApp com IA

Sistema SaaS completo para atendimento WhatsApp com IA, pagamentos e automação.

---

## 🚀 Deploy no Vercel (passo a passo)

### 1. Configurar Supabase

1. Acesse [supabase.com](https://supabase.com) e abra seu projeto
2. Vá em **SQL Editor** e cole todo o conteúdo do arquivo `supabase_migration.sql`
3. Clique em **Run** para criar todas as tabelas

### 2. Deploy no Vercel

```bash
# Opção A: Via CLI
npm install -g vercel
cd patozap
npm install
vercel --prod

# Opção B: Via GitHub
# 1. Suba este projeto para um repositório GitHub
# 2. Acesse vercel.com/new
# 3. Importe o repositório
# 4. Framework: Vite
# 5. Clique em Deploy
```

### 3. Testar localmente

```bash
cd patozap
npm install
npm run dev
# Acesse: http://localhost:3000
```

---

## 🔗 Integrações configuradas

### WhatsApp
| Provider | Como obter |
|----------|-----------|
| **Green API** | [green-api.com](https://green-api.com) — Crie uma instância, copie Instance ID e Token |
| **Z-API** | [z-api.io](https://z-api.io) — Crie instância, copie Instance ID e Client Token |
| **QR Code** | Requer Green API ou Z-API configurado |

### Pagamentos
| Provider | Como obter |
|----------|-----------|
| **PixGo** | [pixgo.org](https://pixgo.org) → Cadastre-se → Checkouts → API Key |
| **Abacate Pay** | [abacatepay.com](https://abacatepay.com) → Dashboard → API Keys |
| **Cakto** | [cakto.com.br](https://cakto.com.br) → Configurações → Integrações |
| **Mercado Pago** | [developers.mercadopago.com](https://developers.mercadopago.com) → Suas integrações → Access Token |

### IA
| Provider | Como obter |
|----------|-----------|
| **OpenAI** | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| **Anthropic** | [console.anthropic.com](https://console.anthropic.com) |
| **Groq** | [console.groq.com](https://console.groq.com) — **Gratuito!** |
| **ElevenLabs** | [elevenlabs.io](https://elevenlabs.io) — 10k chars/mês grátis |

---

## 🏗️ Estrutura do projeto

```
patozap/
├── src/
│   ├── lib/
│   │   ├── supabase.js      # Banco de dados Supabase
│   │   ├── ai.js            # OpenAI + Anthropic + Groq + ElevenLabs
│   │   ├── payments.js      # PixGo + Abacate Pay + Cakto + Mercado Pago
│   │   ├── whatsapp.js      # Green API + Z-API
│   │   └── store.js         # Estado global (Zustand)
│   ├── pages/
│   │   ├── Landing.jsx      # Página de vendas
│   │   ├── Dashboard.jsx    # Painel principal
│   │   └── Admin.jsx        # Painel administrador
│   └── components/dashboard/
│       ├── Overview.jsx     # Visão geral + métricas
│       ├── Chats.jsx        # Multi atendimento CRM
│       ├── Integrations.jsx # WhatsApp + pagamentos
│       ├── AIConfig.jsx     # Configurar IA + ElevenLabs
│       ├── Payments.jsx     # Gerar cobranças Pix
│       ├── Plan.jsx         # Planos + assinar
│       └── Settings.jsx     # Configurações da conta
├── supabase_migration.sql   # Execute no Supabase
├── vercel.json              # Config Vercel
└── package.json
```

---

## 👑 Painel Admin

Para tornar um usuário admin, execute no SQL Editor do Supabase:

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'seu@email.com';
```

Então acesse: `https://seu-site.vercel.app/admin`

---

## 📱 Funcionalidades

- ✅ Landing page completa com planos e depoimentos
- ✅ Cadastro/Login com Supabase Auth
- ✅ Período de teste de 7 dias
- ✅ Multi atendimento WhatsApp em tempo real
- ✅ Painel CRM com status (Aberto / Atendendo / Finalizado)
- ✅ IA com OpenAI, Anthropic Claude, Groq (gratuito)
- ✅ Voz com ElevenLabs
- ✅ Pagamentos via PixGo, Abacate Pay, Cakto, Mercado Pago
- ✅ QR Code Pix gerado automaticamente
- ✅ Verificação automática de pagamento
- ✅ Green API + Z-API + QR Code
- ✅ Painel Admin com gestão de usuários
- ✅ Totalmente responsivo

---

## 💬 Suporte

Dúvidas: contato@patozap.com.br
