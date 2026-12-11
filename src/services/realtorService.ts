import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Lead,
  LeadInput,
  LeadStage,
  Profile,
  Property,
  PropertyInput,
  PropertyStatus,
  Visit,
  VisitInput,
  VisitStatus,
} from '../types/database';
import { sanitizeSlug } from '../utils/formatters';
import {
  DEMO_PROFILE,
  DEMO_PROPERTIES,
  DEMO_SLUG,
} from './demoData';
import { isAdminEmail } from './subscriptionService';

function assertSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase não configurado. Preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.'
    );
  }
  return supabase;
}

function buildStarterProperties(realtorId: string): Omit<Property, 'id' | 'created_at' | 'updated_at'>[] {
  return [
    {
      realtor_id: realtorId,
      title: 'Apartamento Varanda Gourmet — 3 Suítes (Exemplo)',
      type: 'Apartamento',
      purpose: 'Venda',
      price: 1250000,
      condo_fee: 1180,
      iptu: 390,
      city: 'São Paulo',
      neighborhood: 'Vila Mariana',
      address: 'Rua Domingos de Morais, 2100',
      hide_exact_address: true,
      area_m2: 134,
      bedrooms: 3,
      suites: 3,
      bathrooms: 4,
      parking_spots: 2,
      description:
        'Imóvel de exemplo criado automaticamente para você testar sua vitrine pública. Edite ou substitua pelas oportunidades reais da sua carteira.',
      images: [
        'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'Disponível',
      is_published: true,
    },
    {
      realtor_id: realtorId,
      title: 'Casa Moderna com Piscina em Condomínio (Exemplo)',
      type: 'Casa',
      purpose: 'Venda',
      price: 2150000,
      condo_fee: 950,
      iptu: 520,
      city: 'Campinas',
      neighborhood: 'Swiss Park',
      address: 'Av. Dermival Bernardes Siqueira, 880',
      hide_exact_address: true,
      area_m2: 290,
      bedrooms: 4,
      suites: 3,
      bathrooms: 5,
      parking_spots: 4,
      description:
        'Projeto contemporâneo com living integrado, área gourmet completa e piscina aquecida. Personalize este anúncio na aba Meus Imóveis.',
      images: [
        'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'Disponível',
      is_published: true,
    },
    {
      realtor_id: realtorId,
      title: 'Studio Executivo Mobiliado — Locação (Exemplo)',
      type: 'Apartamento',
      purpose: 'Aluguel',
      price: 4900,
      condo_fee: 640,
      iptu: 190,
      city: 'São Paulo',
      neighborhood: 'Pinheiros',
      address: 'Rua dos Pinheiros, 940',
      hide_exact_address: false,
      area_m2: 48,
      bedrooms: 1,
      suites: 1,
      bathrooms: 1,
      parking_spots: 1,
      description:
        'Studio pronto para morar com mobília completa, ar-condicionado e lazer no rooftop.',
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'Disponível',
      is_published: true,
    },
  ];
}

export async function ensureRealtorProfileAndSeed(user: User): Promise<Profile> {
  const client = assertSupabase();
  const email = (user.email || '').trim().toLowerCase();

  let { data: profile, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Erro ao carregar perfil do corretor: ${error.message}`);
  }

  if (!profile) {
    const rawName =
      (user.user_metadata?.full_name as string | undefined) ||
      email.split('@')[0] ||
      'Corretor';
    const baseSlug = sanitizeSlug(rawName) || 'corretor';
    const uniqueSlug = `${baseSlug}-${user.id.replace(/-/g, '').slice(0, 6)}`;
    const admin = isAdminEmail(email);

    const { data: created, error: insertError } = await client
      .from('profiles')
      .insert({
        id: user.id,
        email,
        full_name: rawName,
        agency_name: '',
        creci: (user.user_metadata?.creci as string | undefined) || '',
        phone: (user.user_metadata?.phone as string | undefined) || '',
        slug: uniqueSlug,
        avatar_url: '',
        bio: 'Atendimento consultivo em compra, venda e locação de imóveis selecionados.',
        role: admin ? 'admin' : 'realtor',
        subscription_status: admin ? 'active' : 'trial',
        trial_ends_at: new Date(Date.now() + 3 * 86400_000).toISOString(),
        has_seeded: false,
      })
      .select('*')
      .single();

    if (insertError) {
      throw new Error(`Erro ao inicializar perfil: ${insertError.message}`);
    }
    profile = created;
  }

  const typedProfile = profile as Profile;

  // Automatic post-signup seed on first entry if account has not been seeded yet
  if (!typedProfile.has_seeded) {
    const { count } = await client
      .from('properties')
      .select('id', { count: 'exact', head: true })
      .eq('realtor_id', user.id);

    if ((count || 0) === 0) {
      const { data: insertedProps } = await client
        .from('properties')
        .insert(buildStarterProperties(user.id))
        .select('id');

      const firstPropId = insertedProps?.[0]?.id || null;
      const secondPropId = insertedProps?.[1]?.id || null;

      const { data: insertedLeads } = await client
        .from('leads')
        .insert([
          {
            realtor_id: user.id,
            property_id: firstPropId,
            name: 'Cliente Exemplo — Ana Paula',
            phone: '(11) 99999-0001',
            stage: 'new',
            notes: 'Lead inicial de exemplo gerado ao criar sua conta.',
          },
          {
            realtor_id: user.id,
            property_id: secondPropId,
            name: 'Cliente Exemplo — Carlos Eduardo',
            phone: '(11) 99999-0002',
            stage: 'visit',
            notes: 'Interessado em agendar visita no fim de semana.',
          },
        ])
        .select('id');

      if (secondPropId) {
        const tomorrow = new Date(Date.now() + 86400_000)
          .toISOString()
          .slice(0, 10);
        await client.from('visits').insert({
          realtor_id: user.id,
          property_id: secondPropId,
          lead_id: insertedLeads?.[1]?.id || null,
          client_name: 'Cliente Exemplo — Carlos Eduardo',
          client_phone: '(11) 99999-0002',
          visit_date: tomorrow,
          visit_time: '14:30',
          status: 'scheduled',
          notes: 'Visita inicial de exemplo para explorar sua agenda.',
        });
      }
    }

    await client
      .from('profiles')
      .update({ has_seeded: true })
      .eq('id', user.id);
    typedProfile.has_seeded = true;
  }

  return typedProfile;
}

export async function fetchRealtorWorkspaceData(realtorId: string): Promise<{
  properties: Property[];
  leads: Lead[];
  visits: Visit[];
}> {
  const client = assertSupabase();
  const [propsRes, leadsRes, visitsRes] = await Promise.all([
    client
      .from('properties')
      .select('*')
      .eq('realtor_id', realtorId)
      .order('created_at', { ascending: false }),
    client
      .from('leads')
      .select('*')
      .eq('realtor_id', realtorId)
      .order('created_at', { ascending: false }),
    client
      .from('visits')
      .select('*')
      .eq('realtor_id', realtorId)
      .order('visit_date', { ascending: true })
      .order('visit_time', { ascending: true }),
  ]);

  if (propsRes.error) throw new Error(propsRes.error.message);
  if (leadsRes.error) throw new Error(leadsRes.error.message);
  if (visitsRes.error) throw new Error(visitsRes.error.message);

  return {
    properties: (propsRes.data || []) as Property[],
    leads: (leadsRes.data || []) as Lead[],
    visits: (visitsRes.data || []) as Visit[],
  };
}

// ----------------------------------------------------------------------------
// PROPERTIES CRUD
// ----------------------------------------------------------------------------
export async function createProperty(
  realtorId: string,
  input: PropertyInput
): Promise<Property> {
  const client = assertSupabase();
  const { data, error } = await client
    .from('properties')
    .insert({ ...input, realtor_id: realtorId })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Property;
}

export async function updateProperty(
  propertyId: string,
  patch: Partial<PropertyInput>
): Promise<Property> {
  const client = assertSupabase();
  const { data, error } = await client
    .from('properties')
    .update(patch)
    .eq('id', propertyId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Property;
}

export async function updatePropertyQuickStatus(
  propertyId: string,
  patch: { status?: PropertyStatus; is_published?: boolean }
): Promise<Property> {
  return updateProperty(propertyId, patch);
}

export async function deleteProperty(propertyId: string): Promise<void> {
  const client = assertSupabase();
  const { error } = await client.from('properties').delete().eq('id', propertyId);
  if (error) throw new Error(error.message);
}

// ----------------------------------------------------------------------------
// LEADS CRUD
// ----------------------------------------------------------------------------
export async function createLead(
  realtorId: string,
  input: LeadInput
): Promise<Lead> {
  const client = assertSupabase();
  const { data, error } = await client
    .from('leads')
    .insert({ ...input, realtor_id: realtorId })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Lead;
}

export async function updateLead(
  leadId: string,
  patch: Partial<LeadInput>
): Promise<Lead> {
  const client = assertSupabase();
  const { data, error } = await client
    .from('leads')
    .update(patch)
    .eq('id', leadId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Lead;
}

export async function updateLeadStage(
  leadId: string,
  stage: LeadStage
): Promise<Lead> {
  return updateLead(leadId, { stage });
}

export async function deleteLead(leadId: string): Promise<void> {
  const client = assertSupabase();
  const { error } = await client.from('leads').delete().eq('id', leadId);
  if (error) throw new Error(error.message);
}

// ----------------------------------------------------------------------------
// VISITS CRUD
// ----------------------------------------------------------------------------
export async function createVisit(
  realtorId: string,
  input: VisitInput
): Promise<Visit> {
  const client = assertSupabase();
  const { data, error } = await client
    .from('visits')
    .insert({ ...input, realtor_id: realtorId })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Visit;
}

export async function updateVisit(
  visitId: string,
  patch: Partial<VisitInput>
): Promise<Visit> {
  const client = assertSupabase();
  const { data, error } = await client
    .from('visits')
    .update(patch)
    .eq('id', visitId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Visit;
}

export async function updateVisitStatus(
  visitId: string,
  status: VisitStatus
): Promise<Visit> {
  return updateVisit(visitId, { status });
}

export async function deleteVisit(visitId: string): Promise<void> {
  const client = assertSupabase();
  const { error } = await client.from('visits').delete().eq('id', visitId);
  if (error) throw new Error(error.message);
}

// ----------------------------------------------------------------------------
// PROFILE UPDATE
// ----------------------------------------------------------------------------
export async function updateRealtorProfile(
  userId: string,
  patch: Partial<
    Pick<
      Profile,
      'full_name' | 'agency_name' | 'creci' | 'slug' | 'phone' | 'avatar_url' | 'bio'
    >
  >
): Promise<Profile> {
  const client = assertSupabase();
  const payload = { ...patch };
  if (payload.slug !== undefined) {
    const clean = sanitizeSlug(payload.slug);
    if (clean.length < 3) {
      throw new Error('O link personalizado (slug) deve ter pelo menos 3 caracteres.');
    }
    payload.slug = clean;
  }

  const { data, error } = await client
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        'Este link personalizado já está em uso por outro corretor. Escolha outro nome.'
      );
    }
    throw new Error(error.message);
  }
  return data as Profile;
}

// ----------------------------------------------------------------------------
// SUPABASE STORAGE UPLOADS (with graceful fallback handled by UI)
// ----------------------------------------------------------------------------
export async function uploadImageToStorage(
  bucket: 'property-images' | 'avatars',
  userId: string,
  file: File
): Promise<string> {
  const client = assertSupabase();
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = `${userId}/${safeName}`;

  const { error: uploadError } = await client.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Upload no Storage (${bucket}) indisponível: ${uploadError.message}. Você pode colar a URL da imagem como alternativa.`
    );
  }

  const { data } = client.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

// ----------------------------------------------------------------------------
// PUBLIC SHOWCASE (NO LOGIN REQUIRED)
// ----------------------------------------------------------------------------
export interface PublicShowcaseData {
  realtor: Profile;
  properties: Property[];
  isDemo: boolean;
}

export async function fetchPublicShowcaseBySlug(
  slug: string
): Promise<PublicShowcaseData | null> {
  const cleanSlug = sanitizeSlug(slug);

  if (cleanSlug === DEMO_SLUG) {
    return {
      realtor: DEMO_PROFILE,
      properties: DEMO_PROPERTIES.filter(
        (p) =>
          p.is_published &&
          (p.status === 'Disponível' || p.status === 'Reservado')
      ),
      isDemo: true,
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('slug', cleanSlug)
    .maybeSingle();

  if (profileErr || !profile) {
    return null;
  }

  const { data: props, error: propsErr } = await supabase
    .from('properties')
    .select('*')
    .eq('realtor_id', profile.id)
    .eq('is_published', true)
    .in('status', ['Disponível', 'Reservado'])
    .order('created_at', { ascending: false });

  if (propsErr) {
    throw new Error(propsErr.message);
  }

  return {
    realtor: profile as Profile,
    properties: (props || []) as Property[],
    isDemo: false,
  };
}

export async function fetchPublicPropertyDetail(
  slug: string,
  propertyId: string
): Promise<{
  realtor: Profile;
  property: Property;
  related: Property[];
  isDemo: boolean;
} | null> {
  const showcase = await fetchPublicShowcaseBySlug(slug);
  if (!showcase) return null;

  const property = showcase.properties.find((p) => p.id === propertyId);
  if (!property) return null;

  const related = showcase.properties
    .filter((p) => p.id !== propertyId)
    .slice(0, 3);

  return {
    realtor: showcase.realtor,
    property,
    related,
    isDemo: showcase.isDemo,
  };
}

export interface PublicInquiryPayload {
  realtorId: string;
  propertyId: string;
  clientName: string;
  clientPhone: string;
  visitDate: string;
  visitTime: string;
  notes?: string;
  isDemo?: boolean;
}

export async function submitPublicPropertyInquiry(
  payload: PublicInquiryPayload
): Promise<void> {
  if (payload.isDemo || !isSupabaseConfigured || !supabase) {
    // Simulated delay for realistic demo feedback
    await new Promise((resolve) => setTimeout(resolve, 600));
    return;
  }

  // Try atomic RPC first (creates lead + visit even when anon cannot SELECT leads)
  const { error: rpcError } = await supabase.rpc(
    'submit_public_property_inquiry',
    {
      p_realtor_id: payload.realtorId,
      p_property_id: payload.propertyId,
      p_client_name: payload.clientName,
      p_client_phone: payload.clientPhone,
      p_visit_date: payload.visitDate,
      p_visit_time: payload.visitTime,
      p_notes: payload.notes || '',
    }
  );

  if (!rpcError) return;

  // Fallback to direct inserts if RPC was not deployed yet
  const { error: leadErr } = await supabase.from('leads').insert({
    realtor_id: payload.realtorId,
    property_id: payload.propertyId,
    name: payload.clientName.trim(),
    phone: payload.clientPhone.trim(),
    stage: 'visit',
    notes:
      payload.notes?.trim() ||
      `Interesse enviado pela vitrine pública (visita solicitada para ${payload.visitDate} às ${payload.visitTime}).`,
  });

  if (leadErr) {
    throw new Error(`Não foi possível registrar seu interesse: ${leadErr.message}`);
  }

  const { error: visitErr } = await supabase.from('visits').insert({
    realtor_id: payload.realtorId,
    property_id: payload.propertyId,
    lead_id: null,
    client_name: payload.clientName.trim(),
    client_phone: payload.clientPhone.trim(),
    visit_date: payload.visitDate,
    visit_time: payload.visitTime,
    status: 'scheduled',
    notes: payload.notes?.trim() || '',
  });

  if (visitErr) {
    throw new Error(`Interesse enviado, mas houve erro ao agendar visita: ${visitErr.message}`);
  }
}
