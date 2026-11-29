'use client';

import Script from 'next/script';
import { useState } from 'react';
import { Feedback } from '@/app/ui';

type TossWindow = Window & { TossPayments?: (key: string) => {
  payment: (customer: { customerKey: string }) => { requestPayment: (request: {
    method: 'CARD'; amount: { currency: 'KRW'; value: number }; orderId: string; orderName: string; successUrl: string; failUrl: string;
  }) => Promise<unknown> };
} };

export function TossButton({ clientKey, customerKey, orderId, orderName, amount, site, test }: {
  clientKey: string; customerKey: string; orderId: string; orderName: string; amount: number; site: string; test: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function openPayment() {
    const provider = (window as TossWindow).TossPayments;
    if (!provider || busy) return;
    setBusy(true);
    setError('');
    const fail = new URL('/payment/fail', site);
    fail.searchParams.set('order', orderId);
    try {
      await provider(clientKey).payment({ customerKey }).requestPayment({
        method: 'CARD', amount: { currency: 'KRW', value: amount }, orderId, orderName,
        successUrl: new URL('/payment/success', site).toString(), failUrl: fail.toString(),
      });
    } catch {
      setError('결제창을 열거나 진행할 수 없습니다. 결제 상태를 확인한 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }
  return <div className="stack">
    <Script src="https://js.tosspayments.com/v2/standard" strategy="afterInteractive"
      onReady={() => setLoaded(true)} onError={() => setError('결제창을 불러올 수 없습니다.')} />
    <Feedback error={error} />
    <div><button type="button" disabled={!loaded || busy} onClick={() => void openPayment()}>
      {busy ? '결제창 여는 중' : test ? '카드 테스트 결제' : '카드로 결제하기'}
    </button></div>
  </div>;
}
