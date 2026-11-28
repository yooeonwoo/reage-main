'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import type { Channel } from '@/lib/catalog';

type CartLine = { slug: string; channel: Channel; quantity: number };
const storageKey = 'reage_cart_v2';
const eventName = 'reage:cart-updated';

function readCart(): CartLine[] {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(data) ? data.slice(0, 60).filter((line) => line && typeof line.slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(line.slug) &&
      (line.channel === 'general' || line.channel === 'professional') && Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= 999) : [];
  } catch {
    return [];
  }
}

function writeCart(lines: CartLine[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(lines));
    window.dispatchEvent(new Event(eventName));
    return true;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(eventName, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(eventName, listener);
    window.removeEventListener('storage', listener);
  };
}

const empty = () => '[]';
const snapshot = () => JSON.stringify(readCart());

export function AddToCart({ slug, channel, min, max }: { slug: string; channel: Channel; min: number; max: number }) {
  const [quantity, setQuantity] = useState(String(min));
  const [message, setMessage] = useState('');
  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const lines = readCart();
    const existing = lines.find((line) => line.slug === slug && line.channel === channel);
    const total = Number(quantity) + (existing?.quantity ?? 0);
    if (!Number.isInteger(total) || total < min || total > max) {
      setMessage(`장바구니에 담을 수 있는 수량은 ${min}~${max}개입니다.`);
      return;
    }
    const updated = [...lines.filter((line) => line !== existing), { slug, channel, quantity: total }];
    setMessage(updated.length <= 60 && writeCart(updated) ? '장바구니에 담았습니다.' : '장바구니에 담을 수 없습니다.');
  }
  return <form onSubmit={add} className="stack">
    <label>구매 수량<input type="number" min={min} max={max} value={quantity} onChange={(e) => setQuantity(e.target.value)} required /></label>
    <div className="links"><button>장바구니 담기</button><a href="/cart">장바구니 보기</a></div>
    {message && <p className="message" role="status">{message}</p>}
  </form>;
}

export function CartItems({ names }: { names: Record<string, string> }) {
  const raw = useSyncExternalStore(subscribe, snapshot, empty);
  const lines: CartLine[] = JSON.parse(raw);
  const [error, setError] = useState('');
  return <>
    {lines.length === 0 ? <p className="panel">장바구니가 비어 있습니다.</p> : <ul className="panel stack">{lines.map((line, index) => {
      const base = line.channel === 'general' ? '/products' : '/professional/products';
      return <li key={`${line.channel}/${line.slug}/${index}`} className="links">
        <a href={`${base}/${line.slug}`}>{names[`${line.channel}/${line.slug}`] ?? (line.channel === 'professional' ? '전문가몰 상품' : line.slug)}</a><span>{line.channel === 'general' ? '일반몰' : '전문가몰'} · {line.quantity}개</span>
        <button className="secondary" onClick={() => { setError(writeCart(lines.filter((_, i) => i !== index)) ? '' : '상품을 제거할 수 없습니다.'); }}>삭제</button>
      </li>;
    })}</ul>}
    {error && <p className="message error" role="alert">{error}</p>}
    <div className="links"><a href="/products">일반몰 계속 둘러보기</a>{lines.length > 0 && <a className="button" href="/checkout">주문으로 이동</a>}</div>
  </>;
}
