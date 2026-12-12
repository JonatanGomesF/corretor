import { createClient } from '@supabase/supabase-js';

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

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  try {
    const {
      email = '',
      password = '',
      fullName = '',
      creci = '',
      phone = '',
    } = req.body || {};

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPassword = String(password);
    const cleanName = String(fullName).trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ error: 'Informe um e-mail válido.' });
    }
    if (cleanPassword.length < 6) {
      return res
        .status(400)
        .json({ error: 'A senha deve ter no mínimo 6 caracteres.' });
    }
    if (!cleanName) {
      return res.status(400).json({
        error: 'Informe seu nome profissional ou nome da imobiliária.',
      });
    }

    const admin = getSupabaseAdmin();

    const { data, error } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password: cleanPassword,
      email_confirm: true,
      user_metadata: {
        full_name: cleanName,
        creci: String(creci || '').trim(),
        phone: String(phone || '').trim(),
      },
    });

    if (error) {
      const msg = error.message || '';
      if (
        msg.toLowerCase().includes('already') ||
        msg.toLowerCase().includes('registered') ||
        msg.toLowerCase().includes('exists')
      ) {
        return res.status(409).json({
          error: 'Já existe uma conta cadastrada com este e-mail. Faça login.',
        });
      }
      return res.status(400).json({ error: msg || 'Erro ao criar conta.' });
    }

    return res.status(200).json({
      ok: true,
      userId: data.user?.id || null,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Erro interno ao criar conta.',
    });
  }
}
