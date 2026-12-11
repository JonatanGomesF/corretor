-- ============================================================================
-- ImobiPrime SaaS Multi-Tenant — Supabase PostgreSQL Schema, RLS & Storage
-- ============================================================================
-- Execute este script completo no SQL Editor do seu projeto Supabase.
-- Ele cria todas as tabelas, índices, triggers, políticas RLS e buckets.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABELA: profiles (Corretores, Imobiliárias e Super Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'Corretor de Imóveis',
  agency_name TEXT DEFAULT '',
  creci TEXT DEFAULT '',
  slug TEXT NOT NULL UNIQUE,
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'realtor' CHECK (role IN ('realtor', 'admin')),
  subscription_status TEXT NOT NULL DEFAULT 'trial'
    CHECK (subscription_status IN ('trial', 'active', 'expired', 'blocked')),
  trial_ends_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '3 days'),
  subscription_ends_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  amount_paid NUMERIC(10, 2),
  has_seeded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_slug ON public.profiles(slug);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(LOWER(email));

-- ----------------------------------------------------------------------------
-- 2. TABELA: properties (Carteira de Imóveis Multi-Tenant)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  realtor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Apartamento'
    CHECK (type IN ('Casa', 'Apartamento', 'Terreno', 'Comercial', 'Rural')),
  purpose TEXT NOT NULL DEFAULT 'Venda'
    CHECK (purpose IN ('Venda', 'Aluguel')),
  price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  condo_fee NUMERIC(12, 2) DEFAULT 0,
  iptu NUMERIC(12, 2) DEFAULT 0,
  city TEXT NOT NULL DEFAULT '',
  neighborhood TEXT NOT NULL DEFAULT '',
  address TEXT DEFAULT '',
  hide_exact_address BOOLEAN NOT NULL DEFAULT TRUE,
  area_m2 NUMERIC(10, 2) DEFAULT 0,
  bedrooms INTEGER NOT NULL DEFAULT 0,
  suites INTEGER NOT NULL DEFAULT 0,
  bathrooms INTEGER NOT NULL DEFAULT 0,
  parking_spots INTEGER NOT NULL DEFAULT 0,
  description TEXT DEFAULT '',
  images TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status TEXT NOT NULL DEFAULT 'Disponível'
    CHECK (status IN ('Disponível', 'Reservado', 'Vendido', 'Alugado')),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_properties_realtor ON public.properties(realtor_id);
CREATE INDEX IF NOT EXISTS idx_properties_public_listing
  ON public.properties(realtor_id, is_published, status);

-- ----------------------------------------------------------------------------
-- 3. TABELA: leads (CRM / Funil de Clientes Interessados)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  realtor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'new'
    CHECK (stage IN ('new', 'contacted', 'visit', 'proposal', 'closed', 'lost')),
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_realtor ON public.leads(realtor_id);
CREATE INDEX IF NOT EXISTS idx_leads_stage ON public.leads(realtor_id, stage);

-- ----------------------------------------------------------------------------
-- 4. TABELA: visits (Agenda de Visitas aos Imóveis)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  realtor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL DEFAULT '',
  visit_date DATE NOT NULL,
  visit_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'completed', 'canceled')),
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_visits_realtor ON public.visits(realtor_id);
CREATE INDEX IF NOT EXISTS idx_visits_date ON public.visits(realtor_id, visit_date);

-- ----------------------------------------------------------------------------
-- 5. TABELA: pix_payments (Controle de Pagamentos Pix 30 dias — Mercado Pago)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pix_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mp_payment_id TEXT UNIQUE,
  mp_qr_code TEXT,
  mp_qr_code_base64 TEXT,
  ticket_url TEXT,
  amount NUMERIC(10, 2) NOT NULL DEFAULT 51.00,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'expired')),
  paid_at TIMESTAMPTZ,
  subscription_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pix_payments_user ON public.pix_payments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pix_payments_mp_id ON public.pix_payments(mp_payment_id);

-- ----------------------------------------------------------------------------
-- 6. FUNÇÕES AUXILIARES & TRIGGERS
-- ----------------------------------------------------------------------------

-- Atualiza coluna updated_at automaticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_properties_updated_at ON public.properties;
CREATE TRIGGER trg_properties_updated_at
  BEFORE UPDATE ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_leads_updated_at ON public.leads;
CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_visits_updated_at ON public.visits;
CREATE TRIGGER trg_visits_updated_at
  BEFORE UPDATE ON public.visits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_pix_payments_updated_at ON public.pix_payments;
CREATE TRIGGER trg_pix_payments_updated_at
  BEFORE UPDATE ON public.pix_payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper sem recursão para verificar se o usuário logado é Super Admin
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND (role = 'admin' OR LOWER(email) = 'jonatan.jc1919@gmail.com')
  );
$$;

-- Cria perfil automaticamente ao cadastrar usuário no Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
  v_name TEXT;
  v_base_slug TEXT;
  v_slug TEXT;
  v_is_admin BOOLEAN;
BEGIN
  v_email := LOWER(COALESCE(NEW.email, ''));
  v_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    SPLIT_PART(v_email, '@', 1),
    'Corretor'
  );

  v_base_slug := REGEXP_REPLACE(LOWER(v_name), '[^a-z0-9]+', '-', 'g');
  v_base_slug := TRIM(BOTH '-' FROM v_base_slug);
  IF LENGTH(v_base_slug) < 3 THEN
    v_base_slug := 'corretor';
  END IF;

  v_slug := v_base_slug || '-' || SUBSTRING(REPLACE(NEW.id::TEXT, '-', '') FROM 1 FOR 6);
  v_is_admin := (v_email = 'jonatan.jc1919@gmail.com');

  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    slug,
    role,
    subscription_status,
    trial_ends_at
  )
  VALUES (
    NEW.id,
    v_email,
    v_name,
    v_slug,
    CASE WHEN v_is_admin THEN 'admin' ELSE 'realtor' END,
    CASE WHEN v_is_admin THEN 'active' ELSE 'trial' END,
    NOW() + INTERVAL '3 days'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pix_payments ENABLE ROW LEVEL SECURITY;

-- === PROFILES ===
-- Vitrine pública precisa consultar nome, CRECI, WhatsApp, avatar, bio e slug pelo slug
DROP POLICY IF EXISTS "profiles_public_read" ON public.profiles;
CREATE POLICY "profiles_public_read"
  ON public.profiles FOR SELECT
  USING (TRUE);

-- Próprio corretor pode atualizar seus dados profissionais (mas não role nem assinatura via client)
DROP POLICY IF EXISTS "profiles_owner_update" ON public.profiles;
CREATE POLICY "profiles_owner_update"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_super_admin())
  WITH CHECK (id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "profiles_owner_insert" ON public.profiles;
CREATE POLICY "profiles_owner_insert"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- Impede que usuários comuns alterem role ou status de assinatura diretamente pelo cliente
CREATE OR REPLACE FUNCTION public.protect_profile_subscription_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'service_role' OR public.is_super_admin() THEN
    RETURN NEW;
  END IF;

  NEW.role := OLD.role;
  NEW.subscription_status := OLD.subscription_status;
  NEW.trial_ends_at := OLD.trial_ends_at;
  NEW.subscription_ends_at := OLD.subscription_ends_at;
  NEW.paid_at := OLD.paid_at;
  NEW.amount_paid := OLD.amount_paid;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_subscription_fields();

-- === PROPERTIES ===
-- Público pode ver apenas imóveis publicados com status Disponível ou Reservado
DROP POLICY IF EXISTS "properties_public_select" ON public.properties;
CREATE POLICY "properties_public_select"
  ON public.properties FOR SELECT
  USING (
    (is_published = TRUE AND status IN ('Disponível', 'Reservado'))
    OR realtor_id = auth.uid()
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "properties_realtor_insert" ON public.properties;
CREATE POLICY "properties_realtor_insert"
  ON public.properties FOR INSERT
  TO authenticated
  WITH CHECK (realtor_id = auth.uid());

DROP POLICY IF EXISTS "properties_realtor_update" ON public.properties;
CREATE POLICY "properties_realtor_update"
  ON public.properties FOR UPDATE
  TO authenticated
  USING (realtor_id = auth.uid() OR public.is_super_admin())
  WITH CHECK (realtor_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "properties_realtor_delete" ON public.properties;
CREATE POLICY "properties_realtor_delete"
  ON public.properties FOR DELETE
  TO authenticated
  USING (realtor_id = auth.uid() OR public.is_super_admin());

-- === LEADS ===
-- Apenas o corretor dono vê, edita e exclui seus leads
DROP POLICY IF EXISTS "leads_realtor_select" ON public.leads;
CREATE POLICY "leads_realtor_select"
  ON public.leads FOR SELECT
  TO authenticated
  USING (realtor_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "leads_realtor_update" ON public.leads;
CREATE POLICY "leads_realtor_update"
  ON public.leads FOR UPDATE
  TO authenticated
  USING (realtor_id = auth.uid() OR public.is_super_admin())
  WITH CHECK (realtor_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "leads_realtor_delete" ON public.leads;
CREATE POLICY "leads_realtor_delete"
  ON public.leads FOR DELETE
  TO authenticated
  USING (realtor_id = auth.uid() OR public.is_super_admin());

-- Corretor autenticado cria seus leads E cliente final (anon) pode enviar interesse via vitrine pública
DROP POLICY IF EXISTS "leads_insert_realtor_or_public" ON public.leads;
CREATE POLICY "leads_insert_realtor_or_public"
  ON public.leads FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    realtor_id = auth.uid()
    OR (
      property_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.properties p
        WHERE p.id = property_id
          AND p.realtor_id = leads.realtor_id
          AND p.is_published = TRUE
          AND p.status IN ('Disponível', 'Reservado')
      )
    )
  );

-- === VISITS ===
DROP POLICY IF EXISTS "visits_realtor_select" ON public.visits;
CREATE POLICY "visits_realtor_select"
  ON public.visits FOR SELECT
  TO authenticated
  USING (realtor_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "visits_realtor_update" ON public.visits;
CREATE POLICY "visits_realtor_update"
  ON public.visits FOR UPDATE
  TO authenticated
  USING (realtor_id = auth.uid() OR public.is_super_admin())
  WITH CHECK (realtor_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "visits_realtor_delete" ON public.visits;
CREATE POLICY "visits_realtor_delete"
  ON public.visits FOR DELETE
  TO authenticated
  USING (realtor_id = auth.uid() OR public.is_super_admin());

-- Corretor autenticado agenda visitas E cliente final (anon) agenda pela vitrine pública
DROP POLICY IF EXISTS "visits_insert_realtor_or_public" ON public.visits;
CREATE POLICY "visits_insert_realtor_or_public"
  ON public.visits FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    realtor_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.properties p
      WHERE p.id = property_id
        AND p.realtor_id = visits.realtor_id
        AND p.is_published = TRUE
        AND p.status IN ('Disponível', 'Reservado')
    )
  );

-- === PIX PAYMENTS ===
-- Usuário lê apenas seus próprios pagamentos Pix; criação/atualização via API (service_role)
DROP POLICY IF EXISTS "pix_payments_owner_select" ON public.pix_payments;
CREATE POLICY "pix_payments_owner_select"
  ON public.pix_payments FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 7.1 PERMISSÕES EXPLICITAMENTE CONCEDIDAS (Obrigatório em projetos Supabase recentes)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.profiles, public.properties TO anon;
GRANT INSERT ON public.leads, public.visits TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.profiles, public.properties, public.leads, public.visits
  TO authenticated;
GRANT SELECT ON public.pix_payments TO authenticated;

GRANT ALL PRIVILEGES
  ON public.profiles, public.properties, public.leads, public.visits, public.pix_payments
  TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 8. RPC PÚBLICA PARA AGENDAMENTO COMBINADO (Lead + Visita sem exposição de SELECT)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_public_property_inquiry(
  p_realtor_id UUID,
  p_property_id UUID,
  p_client_name TEXT,
  p_client_phone TEXT,
  p_visit_date DATE,
  p_visit_time TEXT,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lead_id UUID;
  v_visit_id UUID;
BEGIN
  -- Garante que o imóvel pertence ao corretor e está publicado
  IF NOT EXISTS (
    SELECT 1
    FROM public.properties
    WHERE id = p_property_id
      AND realtor_id = p_realtor_id
      AND is_published = TRUE
      AND status IN ('Disponível', 'Reservado')
  ) THEN
    RAISE EXCEPTION 'Imóvel não disponível para agendamento.';
  END IF;

  INSERT INTO public.leads (realtor_id, property_id, name, phone, stage, notes)
  VALUES (
    p_realtor_id,
    p_property_id,
    TRIM(p_client_name),
    TRIM(p_client_phone),
    'visit',
    COALESCE(NULLIF(TRIM(p_notes), ''), 'Interesse enviado pela vitrine pública com pedido de visita.')
  )
  RETURNING id INTO v_lead_id;

  INSERT INTO public.visits (
    realtor_id,
    property_id,
    lead_id,
    client_name,
    client_phone,
    visit_date,
    visit_time,
    status,
    notes
  )
  VALUES (
    p_realtor_id,
    p_property_id,
    v_lead_id,
    TRIM(p_client_name),
    TRIM(p_client_phone),
    p_visit_date,
    TRIM(p_visit_time),
    'scheduled',
    COALESCE(TRIM(p_notes), '')
  )
  RETURNING id INTO v_visit_id;

  RETURN jsonb_build_object(
    'lead_id', v_lead_id,
    'visit_id', v_visit_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_public_property_inquiry(UUID, UUID, TEXT, TEXT, DATE, TEXT, TEXT)
  TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 9. SUPABASE STORAGE (Buckets & Políticas de Fotos de Imóveis e Avatares)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('property-images', 'property-images', TRUE),
  ('avatars', 'avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Leitura pública das fotos dos imóveis e fotos de perfil
DROP POLICY IF EXISTS "storage_public_read" ON storage.objects;
CREATE POLICY "storage_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('property-images', 'avatars'));

-- Upload autenticado apenas na pasta do próprio corretor (<user_id>/...)
DROP POLICY IF EXISTS "storage_realtor_upload" ON storage.objects;
CREATE POLICY "storage_realtor_upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('property-images', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "storage_realtor_update" ON storage.objects;
CREATE POLICY "storage_realtor_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('property-images', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "storage_realtor_delete" ON storage.objects;
CREATE POLICY "storage_realtor_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('property-images', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );
