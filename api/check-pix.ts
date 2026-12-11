import { ACCESS_PRICE_BRL, verifyBearerUser } from './_supabaseAdmin';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  try {
    const { user, admin } = await verifyBearerUser(req.headers.authorization);
    const mpAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    if (!mpAccessToken) {
      return res.status(500).json({
        error: 'MERCADOPAGO_ACCESS_TOKEN não configurado no servidor.',
      });
    }

    let paymentId = req.body?.paymentId as string | undefined;

    if (!paymentId) {
      const { data: latest } = await admin
        .from('pix_payments')
        .select('mp_payment_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      paymentId = latest?.mp_payment_id || undefined;
    }

    if (!paymentId) {
      return res.status(400).json({ error: 'Nenhum pagamento Pix encontrado.' });
    }

    const mpRes = await fetch(
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        headers: {
          Authorization: `Bearer ${mpAccessToken}`,
        },
      }
    );

    const mpData = await mpRes.json();
    if (!mpRes.ok) {
      return res.status(502).json({
        error: mpData?.message || 'Erro ao consultar pagamento no Mercado Pago.',
      });
    }

    const mpStatus = String(mpData.status || 'pending');
    const isApproved = mpStatus === 'approved';

    if (isApproved) {
      const now = new Date();
      const expires = new Date(now.getTime() + 30 * 86400_000);
      const amount = Number(mpData.transaction_amount || ACCESS_PRICE_BRL);

      await admin
        .from('pix_payments')
        .update({
          status: 'approved',
          paid_at: now.toISOString(),
          subscription_expires_at: expires.toISOString(),
        })
        .eq('mp_payment_id', paymentId)
        .eq('user_id', user.id);

      await admin
        .from('profiles')
        .update({
          subscription_status: 'active',
          paid_at: now.toISOString(),
          subscription_ends_at: expires.toISOString(),
          amount_paid: amount,
        })
        .eq('id', user.id);

      return res.status(200).json({
        paid: true,
        status: 'active',
        mpStatus,
      });
    }

    return res.status(200).json({
      paid: false,
      status: mpStatus,
      mpStatus,
    });
  } catch (err: any) {
    return res.status(401).json({
      error: err?.message || 'Erro ao verificar pagamento Pix.',
    });
  }
}
