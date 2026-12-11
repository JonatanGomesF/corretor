import { createClient } from '@supabase/supabase-js';

export const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'jonatan.jc1919@gmail.com'
)
  .trim()
  .toLowerCase();

export const ACCESS_PRICE_BRL = Number(process.env.ACCESS_PRICE_BRL || 51);

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (!url || !serviceRoleKey) {
    throw new Error(
      'SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não configurados no servidor.'
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function verifyBearerUser(authHeader: string | undefined) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Token de autenticação ausente.');
  }
  const token = authHeader.slice(7).trim();
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    throw new Error('Sessão inválida ou expirada.');
  }
  return { user: data.user, admin };
}
