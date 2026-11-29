import type { ReactNode } from 'react';
import { BrandLogo } from '@/app/brand-logo';
import './auth.css';

const navigation = [
  ['/reage-story.html', '브랜드'],
  ['/therapy.html', '레아쥬테라피'],
  ['/reage-device.html', '제품소개'],
  ['/review.html', '후기'],
  ['/gallery.html', '갤러리'],
  ['/professional', '전문가몰'],
] as const;

export function AuthFrame({ title, children, english = false }: { title: string; children: ReactNode; english?: boolean }) {
  return <div className="reage-auth">
    <header className="reage-auth-header">
      <div className="reage-auth-header-inner">
        <a className="wordmark" href="/" aria-label="레아쥬 홈"><BrandLogo decorative /></a>
        <nav className="reage-auth-nav" aria-label="주요 메뉴">{navigation.map(([href, label]) => <a key={href} href={href}>{label}</a>)}</nav>
        <nav className="reage-auth-utilities" aria-label="계정 메뉴">
          <a href="/login" aria-current={english ? 'page' : undefined}>로그인</a><a href="/cart">장바구니</a>
        </nav>
      </div>
    </header>
    <main className="reage-auth-main" aria-labelledby="reage-auth-title">
      <div className="reage-auth-content">
        <BrandLogo decorative className="reage-auth-mark" />
        <h1 id="reage-auth-title" lang={english ? 'en' : undefined}>{title}</h1>
        {children}
      </div>
    </main>
    <footer className="reage-auth-footer">
      <div className="reage-auth-footer-inner">
        <section aria-label="회사 정보">
          <h2>주식회사 리플런스</h2>
          <address>
            대표자 조예나<br />
            서울 강남구 학동로20길 19-3, 3층<br />
            대표 전화 <a href="tel:01096799498">010-9679-9498</a><br />
            사업자등록번호 872-86-01179
          </address>
        </section>
        <nav aria-label="사이트 맵">
          <h2>사이트 맵</h2>
          <a href="/reage-story.html">브랜드소개</a>
          <a href="/reage-device.html">제품소개</a>
          <a href="/magazine.html">매거진</a>
          <a href="/contact.html?tab=intro">도입 상담</a>
        </nav>
        <nav aria-label="SNS">
          <h2>SNS</h2>
          <a href="https://www.instagram.com/reage_official">Instagram</a>
        </nav>
      </div>
    </footer>
  </div>;
}
