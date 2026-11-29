'use server';

import { redirect } from 'next/navigation';
import { field, type FormState } from '@/lib/forms';
import { requireProfessional } from '@/lib/supabase';
import { paymentConfig } from '@/lib/toss-payment';

export async function createCheckout(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireProfessional('/checkout');
  const config = paymentConfig();
  if (!config) return { error: '결제 설정을 준비 중입니다.' };
  const request_id = field(form, 'request');
  const receiver = field(form, 'recipient');
  const telephone = field(form, 'phone').replace(/[ -]/g, '');
  const postal = field(form, 'postal');
  const street = field(form, 'street');
  const detail = field(form, 'detail');
  const coupon = field(form, 'coupon').toUpperCase();
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(request_id) ||
      !receiver || receiver.length > 80 || !/^\d{9,11}$/.test(telephone) || !/^\d{5}$/.test(postal) ||
      !street || street.length > 200 || detail.length > 120 || (coupon && !/^[A-Z0-9_-]{3,40}$/.test(coupon))) {
    return { error: '수령인, 연락처, 배송지와 쿠폰 코드를 확인해 주세요.' };
  }
  const cart = field(form, 'cart');
  if (cart.length > 14000) return { error: '장바구니 상품을 확인해 주세요.' };
  let items: unknown;
  try { items = JSON.parse(cart); } catch { return { error: '장바구니 상품을 확인해 주세요.' }; }
  if (!Array.isArray(items) || items.length < 1 || items.length > 60 ||
      items.some(line => !line || typeof line.slug !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(line.slug) ||
        line.slug.length > 90 || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 999)) {
    return { error: '장바구니 상품과 수량을 확인해 주세요.' };
  }
  const orderItems = items.map(({ slug, quantity }) => ({ slug, quantity })).sort((a,b) => a.slug.localeCompare(b.slug));
  const { data, error } = await db.rpc('reage_create_checkout', { request_id, items: orderItems, receiver, telephone,
    address: [postal, street, detail].filter(Boolean).join(' '), coupon, mode: config.mode });
  if (error || typeof data !== 'string') {
    return { error: error?.message === 'Coupon unavailable' ? '이 주문에는 사용할 수 없는 쿠폰입니다.'
      : '주문을 만들 수 없습니다. 상품의 재고와 구매 수량을 확인해 주세요.' };
  }
  redirect(`/payment/${encodeURIComponent(data)}`);
}
