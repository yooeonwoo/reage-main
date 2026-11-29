'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { adminGroups } from './modules';

export function AdminNavigation() {
  const pathname = usePathname();
  const active = adminGroups.flatMap(group => group.items).find(item => pathname === item.href || pathname.startsWith(item.href + '/'));
  return <>
    <nav className="ops-nav" aria-label="관리자 메뉴">
      {adminGroups.map(group => <details key={group.title}>
        <summary data-active={group.items.some(item => item === active)}>{group.title}</summary>
        <div>{group.items.map(item => <a key={item.href} href={item.href} aria-current={active === item ? 'page' : undefined}>{item.title}</a>)}</div>
      </details>)}
    </nav>
  </>;
}

export function AdminBreadcrumb() {
  const pathname = usePathname();
  const active = adminGroups.flatMap(group => group.items).find(item => pathname === item.href || pathname.startsWith(item.href + '/'));
  return <nav className="ops-breadcrumb" aria-label="현재 위치">
    <a href="/admin" aria-current={active ? undefined : 'page'}>대시보드</a>
    {active && <><span aria-hidden="true">/</span><a href={active.href} aria-current={pathname === active.href ? 'page' : undefined}>{active.title}</a></>}
  </nav>;
}

export function AdminDashboard() {
  const [search, setSearch] = useState('');
  const term = search.trim().toLocaleLowerCase('ko-KR');
  const groups = adminGroups.map(group => ({
    ...group, items: group.items.filter(item => `${group.title} ${item.title} ${item.description}`.toLocaleLowerCase('ko-KR').includes(term)),
  })).filter(group => group.items.length > 0);
  return <>
    <div className="ops-title">
      <h1>관리자 대시보드</h1>
      <label>메뉴 검색<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="메뉴 이름 또는 기능" /></label>
    </div>
    {groups.map(group => <section className="ops-group" key={group.title}>
      <h2>{group.title}</h2>
      <div className="ops-cards">{group.items.map(item => <a href={item.href} key={item.href} className="ops-card">
        <strong>{item.title}</strong><span>{item.description}</span><span className="ops-card-arrow" aria-hidden="true">→</span>
      </a>)}</div>
    </section>)}
    {!groups.length && <p role="status" className="panel">일치하는 메뉴가 없습니다.</p>}
  </>;
}
