import {
  ACCESS_PRICE_BRL,
  verifyBearerUser,
} from './_supabaseAdmin';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  try {
    const { user, admin } = await verifyBearerUser(req.headers.authorization);
    const mpAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    if (!mpAccessToken) {
      return res.status(500).json({
        error: 'MERCADOPAGO_ACCESS_TOKEN não configurado nas variáveis do servidor.',
      });
    }

    const { data: profile } = await admin
      .from('profiles')
      .select('subscription_status, subscription_ends_at, email, full_name')
      .eq('id', user.id)
      .maybeSingle();

    if (
      profile?.subscription_status === 'active' &&
      profile?.subscription_ends_at &&
      Date.parse(profile.subscription_ends_at) > Date.now()
    ) {
      return res.status(200).json({ alreadyActive: true });
    }

    const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mpAccessToken}`,
        'X-Idempotency-Key': `imobiprime-${user.id}-${Date.now()}`,
      },
      body: JSON.stringify({
        transaction_amount: ACCESS_PRICE_BRL,
        description: 'ImobiPrime SaaS — Assinatura Corretor 30 dias (Pix)',
        payment_method_id: 'pix',
        payer: {
          email: user.email || profile?.email || 'corretor@imobiprime.app',
          first_name: (profile?.full_name || 'Corretor').split(' ')[0],
        },
        external_reference: user.id,
      }),
    });

    const mpData = await mpRes.json();
    if (!mpRes.ok) {
      return res.status(502).json({
        error:
          mpData?.message ||
          'Erro ao criar cobrança Pix no Mercado Pago.',
      });
    }

    const paymentId = String(mpData.id);
    const txData = mpData.point_of_interaction?.transaction_data || {};
    const qrCode = txData.qr_code || '';
    const qrCodeBase64 = txData.qr_code_base64 || '';
    const ticketUrl = txData.ticket_url || '';

    await admin.from('pix_payments').insert({
      user_id: user.id,
      mp_payment_id: paymentId,
      mp_qr_code: qrCode,
      mp_qr_code_base64: qrCodeBase64,
      ticket_url: ticketUrl,
      amount: ACCESS_PRICE_BRL,
      status: 'pending',
    });

    return res.status(200).json({
      paymentId,
      qrCode,
      qrCodeBase64,
      ticketUrl,
      amount: ACCESS_PRICE_BRL,
    });
  } catch (err: any) {
    return res.status(401).json({
      error: err?.message || 'Erro ao gerar cobrança Pix.',
    });
  }
}
