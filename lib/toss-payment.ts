import { createClient } from '@supabase/supabase-js';
import { supabaseSettings } from './supabase';

export function paymentConfig() {
  const mode = process.env.REAGE_PAYMENT_MODE;
  const secret = process.env.TOSS_SECRET_KEY;
  const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;
  const dbKey = process.env.SUPABASE_SECRET_KEY;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const source = supabaseSettings();
  if ((mode !== 'test' && mode !== 'live') || !secret || !clientKey || !dbKey || !site || !source ||
      !clientKey.startsWith(mode + '_ck_') || !secret.startsWith(mode + '_sk_')) return null;
  let url: URL;
  try { url = new URL(site); } catch { return null; }
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || (mode === 'live' && url.protocol !== 'https:')) return null;
  return { mode, secret, clientKey, site: url.origin, dbUrl: source.url, dbKey };
}

export type PaymentConfig = NonNullable<ReturnType<typeof paymentConfig>>;

export function paymentDb(config: PaymentConfig) {
  return createClient(config.dbUrl, config.dbKey, { auth: { autoRefreshToken: false, persistSession: false } });
}

export type TossPayment = {
  paymentKey: string; orderId: string; totalAmount: number; currency: string; status: string;
  balanceAmount: number; lastTransactionKey?: string | null;
  isPartialCancelable?: boolean;
  cancels?: { transactionKey: string; cancelAmount: number; cancelStatus?: string; cancelReason: string }[] | null;
};

export async function tossRequest(config: PaymentConfig, path: string, options?: { key: string; body: Record<string, unknown> }): Promise<TossPayment | null> {
  const headers: Record<string, string> = { Authorization: 'Basic ' + Buffer.from(config.secret + ':').toString('base64') };
  if (options) {
    headers['Content-Type'] = 'application/json';
    headers['Idempotency-Key'] = options.key;
  }
  try {
    const result = await fetch('https://api.tosspayments.com/v1/payments' + path, {
      method: options ? 'POST' : 'GET', headers, body: options ? JSON.stringify(options.body) : undefined,
      cache: 'no-store', signal: AbortSignal.timeout(9000), redirect: 'error',
    });
    return result.ok ? await result.json() as TossPayment : null;
  } catch {
    return null;
  }
}

export function matchesPayment(result: TossPayment | null, key: string, order: string, amount: number): result is TossPayment {
  return !!result && result.paymentKey === key && result.orderId === order && result.totalAmount === amount && result.currency === 'KRW';
}
