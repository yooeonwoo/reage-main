import type { ReactNode } from 'react';
import { BrandLogo } from './brand-logo';

export function StoreFrame({ title, children, narrow = false, intro }: { title: string; children: ReactNode; narrow?: boolean; intro?: string }) {
  return <>
    <header className="site-header"><div className="site-nav">
      <a className="wordmark" href="/" aria-label="레아쥬 홈"><BrandLogo decorative /></a>
      <nav aria-label="주요 메뉴"><a href="/reage-device.html">제품소개</a><a href="/professional">전문가몰</a></nav>
      <nav aria-label="계정 메뉴"><a href="/mypage">마이페이지</a><a href="/cart">장바구니</a></nav>
    </div></header>
    <main className={narrow ? 'shell narrow' : 'shell'}>
      <h1>{title}</h1>
      {intro && <p className="muted">{intro}</p>}
      {children}
    </main>
  </>;
}

export function Feedback({ error, success }: { error?: string; success?: string }) {
  if (error) return <p role="alert" className="message error">{error}</p>;
  if (success) return <p role="status" className="message success">{success}</p>;
  return null;
}
