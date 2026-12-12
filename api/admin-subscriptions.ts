import { createClient } from '@supabase/supabase-js';

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'jonatan.jc1919@gmail.com')
  .trim()
  .toLowerCase();
const ACCESS_PRICE_BRL = Number(process.env.ACCESS_PRICE_BRL || 51);

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceRoleKey) {
    throw new Error(
      'SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não configurados na Vercel.'
    );
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function verifyBearerUser(authHeader: string | undefined) {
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

export default async function handler(req: any, res: any) {
  try {
    const { user, admin } = await verifyBearerUser(req.headers.authorization);
    const callerEmail = (user.email || '').trim().toLowerCase();

    const { data: callerProfile } = await admin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const isAdmin =
      callerEmail === ADMIN_EMAIL || callerProfile?.role === 'admin';

    if (!isAdmin) {
      return res.status(403).json({
        error: 'Acesso restrito ao Super Admin.',
      });
    }

    if (req.method === 'GET') {
      const { data: profiles, error } = await admin
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      const users = (profiles || []).map((p: any) => ({
        user_id: p.id,
        email: p.email,
        display_name: p.full_name || p.email,
        agency_name: p.agency_name || '',
        creci: p.creci || '',
        slug: p.slug || '',
        created_at: p.created_at,
        is_admin:
          p.role === 'admin' ||
          String(p.email || '').toLowerCase() === ADMIN_EMAIL,
        status: p.subscription_status || 'expired',
        trial_ends_at: p.trial_ends_at || null,
        paid_at: p.paid_at || null,
        subscription_expires_at: p.subscription_ends_at || null,
        amount_paid: p.amount_paid ?? null,
      }));

      return res.status(200).json({ users });
    }

    if (req.method === 'POST') {
      const { action, email, days = 3 } = req.body || {};
      const cleanEmail = String(email || '').trim().toLowerCase();

      if (!cleanEmail) {
        return res.status(400).json({ error: 'E-mail é obrigatório.' });
      }

      const { data: target, error: findErr } = await admin
        .from('profiles')
        .select('id, email')
        .ilike('email', cleanEmail)
        .maybeSingle();

      if (findErr || !target) {
        return res.status(404).json({
          error: `Nenhum corretor cadastrado com o e-mail ${cleanEmail}.`,
        });
      }

      const now = new Date();

      if (action === 'grant_trial') {
        const trialDays = Math.max(1, Math.min(365, Number(days) || 3));
        const trialEnds = new Date(now.getTime() + trialDays * 86400_000);
        const { error: updErr } = await admin
          .from('profiles')
          .update({
            subscription_status: 'trial',
            trial_ends_at: trialEnds.toISOString(),
          })
          .eq('id', target.id);
        if (updErr) return res.status(500).json({ error: updErr.message });
        return res.status(200).json({ ok: true });
      }

      if (action === 'activate') {
        const expires = new Date(now.getTime() + 30 * 86400_000);
        const { error: updErr } = await admin
          .from('profiles')
          .update({
            subscription_status: 'active',
            paid_at: now.toISOString(),
            subscription_ends_at: expires.toISOString(),
            amount_paid: ACCESS_PRICE_BRL,
          })
          .eq('id', target.id);
        if (updErr) return res.status(500).json({ error: updErr.message });
        return res.status(200).json({ ok: true });
      }

      if (action === 'revoke') {
        const { error: updErr } = await admin
          .from('profiles')
          .update({
            subscription_status: 'blocked',
          })
          .eq('id', target.id);
        if (updErr) return res.status(500).json({ error: updErr.message });
        return res.status(200).json({ ok: true });
      }

      return res.status(400).json({ error: 'Ação inválida.' });
    }

    return res.status(405).json({ error: 'Método não permitido.' });
  } catch (err: any) {
    return res.status(401).json({
      error: err?.message || 'Erro de autorização.',
    });
  }
}
