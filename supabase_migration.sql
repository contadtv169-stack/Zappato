-- =====================================================
-- PatoZap - Schema completo para Supabase
-- Execute este SQL no Editor SQL do Supabase
-- =====================================================

-- Profiles (estende auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id            uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         text,
  name          text,
  company       text,
  phone         text,
  role          text DEFAULT 'user',        -- 'user' | 'admin'
  plan          text DEFAULT 'basic',       -- 'basic' | 'premium'
  status        text DEFAULT 'trial',       -- 'trial' | 'active' | 'blocked' | 'expired'
  trial_ends_at timestamptz DEFAULT (NOW() + INTERVAL '7 days'),
  subscription_expires_at timestamptz,

  -- WhatsApp
  whatsapp_provider   text DEFAULT '',      -- 'greenapi' | 'zapi' | 'qrcode'
  whatsapp_instance   text DEFAULT '',
  whatsapp_token      text DEFAULT '',
  whatsapp_connected  boolean DEFAULT false,

  -- IA
  ai_provider     text DEFAULT 'openai',    -- 'openai' | 'anthropic' | 'groq' | 'elevenlabs'
  ai_api_key      text DEFAULT '',
  ai_system_prompt text DEFAULT '',
  ai_auto_reply   boolean DEFAULT false,
  ai_voice_enabled boolean DEFAULT false,
  elevenlabs_api_key text DEFAULT '',
  elevenlabs_voice_id text DEFAULT 'EXAVITQu4vr4xnSDxMaL',
  groq_api_key    text DEFAULT '',

  -- Pagamentos
  pixgo_api_key       text DEFAULT '',
  abacatepay_api_key  text DEFAULT '',
  cakto_api_key       text DEFAULT '',
  mercadopago_token   text DEFAULT '',
  default_payment_provider text DEFAULT 'pixgo',

  -- Mensagens automáticas
  auto_greeting   text DEFAULT 'Olá! Bem-vindo ao nosso atendimento. Em breve iremos te responder. 😊',
  away_message    text DEFAULT 'No momento estamos fora do horário. Retornaremos em breve!',

  created_at timestamptz DEFAULT NOW(),
  updated_at timestamptz DEFAULT NOW()
);

-- Chats
CREATE TABLE IF NOT EXISTS public.chats (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  contact_name    text,
  contact_number  text,
  contact_avatar  text,
  status          text DEFAULT 'open',     -- 'open' | 'attending' | 'closed'
  source          text DEFAULT 'whatsapp', -- 'whatsapp' | 'manual'
  last_message    text DEFAULT '',
  unread_count    integer DEFAULT 0,
  tags            text[] DEFAULT '{}',
  assigned_to     uuid,
  created_at      timestamptz DEFAULT NOW(),
  updated_at      timestamptz DEFAULT NOW()
);

-- Messages
CREATE TABLE IF NOT EXISTS public.messages (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id   uuid REFERENCES public.chats(id) ON DELETE CASCADE,
  user_id   uuid REFERENCES public.profiles(id),
  text      text NOT NULL,
  type      text DEFAULT 'received',  -- 'received' | 'sent' | 'ai' | 'system' | 'audio'
  media_url text,
  read      boolean DEFAULT false,
  created_at timestamptz DEFAULT NOW()
);

-- Payments
CREATE TABLE IF NOT EXISTS public.payments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount       numeric(10,2) NOT NULL,
  description  text,
  status       text DEFAULT 'pending',  -- 'pending' | 'paid' | 'failed' | 'expired'
  provider     text DEFAULT 'pixgo',    -- 'pixgo' | 'abacatepay' | 'cakto' | 'mercadopago'
  external_id  text,
  pix_code     text,
  pix_qr_base64 text,
  pix_key      text,
  payment_url  text,
  paid_at      timestamptz,
  expires_at   timestamptz,
  metadata     jsonb DEFAULT '{}',
  created_at   timestamptz DEFAULT NOW()
);

-- Quick Replies (respostas prontas)
CREATE TABLE IF NOT EXISTS public.quick_replies (
  id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id  uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title    text NOT NULL,
  content  text NOT NULL,
  shortcut text,
  created_at timestamptz DEFAULT NOW()
);

-- Webhooks log
CREATE TABLE IF NOT EXISTS public.webhook_logs (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid REFERENCES public.profiles(id),
  provider   text,
  event      text,
  payload    jsonb,
  processed  boolean DEFAULT false,
  created_at timestamptz DEFAULT NOW()
);

-- ─── RLS ──────────────────────────────────────────────────────────
ALTER TABLE public.profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quick_replies ENABLE ROW LEVEL SECURITY;

-- Profiles: cada user vê/edita o próprio
CREATE POLICY "profiles_self" ON public.profiles
  FOR ALL USING (auth.uid() = id);

-- Admin vê tudo
CREATE POLICY "profiles_admin" ON public.profiles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Chats: user vê os próprios
CREATE POLICY "chats_owner" ON public.chats
  FOR ALL USING (user_id = auth.uid());

-- Messages: user vê mensagens dos seus chats
CREATE POLICY "messages_owner" ON public.messages
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.chats WHERE id = chat_id AND user_id = auth.uid())
  );

-- Payments: user vê os próprios
CREATE POLICY "payments_owner" ON public.payments
  FOR ALL USING (user_id = auth.uid());

-- Quick replies: user vê os próprios
CREATE POLICY "quick_replies_owner" ON public.quick_replies
  FOR ALL USING (user_id = auth.uid());

-- ─── REALTIME ─────────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE public.chats;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;

-- ─── INDEXES ──────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_chats_user_id    ON public.chats(user_id);
CREATE INDEX IF NOT EXISTS idx_chats_status     ON public.chats(status);
CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON public.messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status  ON public.payments(status);

-- ─── TRIGGER: updated_at ─────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER chats_updated_at    BEFORE UPDATE ON public.chats    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
