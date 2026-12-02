'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AdminIcon } from './icons';
import { adminGroups } from './modules';

const adminItems = adminGroups.flatMap(group => [...group.items]);
const itemPath = (id: string) => `/admin/${id}`;

function getActiveItem(pathname: string) {
  return adminItems.find(({ id }) => pathname === itemPath(id) || pathname.startsWith(itemPath(id) + '/'));
}

export function AdminNavigation() {
  const pathname = usePathname();
  const active = getActiveItem(pathname);
  const header = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (!expanded) return;

    function dismissOutside(event: PointerEvent | FocusEvent) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setExpanded(null);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (header.current?.contains(document.activeElement)) {
        header.current.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
      }
      setExpanded(null);
    }

    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [expanded]);

  return (
    <header className="ops-header" ref={header}>
      <div className="ops-header-inner">
        <Link className="ops-brand" href="/admin" aria-label="관리자 대시보드" onClick={() => setExpanded(null)}>Admin</Link>
        <nav className="ops-nav" aria-label="관리자 메뉴">
          {adminGroups.map(group => {
            const open = expanded === group.title;
            return (
              <div className="ops-nav-group" key={group.title}
                onPointerEnter={event => { if (event.pointerType === 'mouse') setExpanded(group.title); }}
                onPointerLeave={event => {
                  if (event.pointerType === 'mouse' && !event.currentTarget.contains(document.activeElement)) {
                    setExpanded(current => current === group.title ? null : current);
                  }
                }}>
                <button type="button" className="ops-nav-trigger"
                  data-active={group.items.some(item => item.id === active?.id)}
                  aria-expanded={open} onClick={event => {
                    const mouse = event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === 'mouse';
                    setExpanded(open && !mouse ? null : group.title);
                  }}>
                  {group.title}<AdminIcon name="down" />
                </button>
                {open && <div className="ops-dropdown">
                  <div className="ops-menu-links">
                    {group.items.map(item => (
                      <Link key={item.id} href={itemPath(item.id)}
                        aria-current={item.id === active?.id ? 'page' : undefined} onClick={() => setExpanded(null)}>
                        <AdminIcon name={item.id} />{item.title}
                      </Link>
                    ))}
                  </div>
                </div>}
              </div>
            );
          })}
        </nav>
        <Link href="/" className="ops-icon-button ops-home" title="홈페이지로 이동" aria-label="공개 홈페이지">
          <AdminIcon name="home" />
        </Link>
        <div className="ops-mobile">
          <button className="ops-icon-button" type="button" aria-label="관리자 메뉴 열기" aria-expanded={expanded === 'mobile'}
            onClick={() => setExpanded(expanded === 'mobile' ? null : 'mobile')}>
            <AdminIcon name="menu" />
          </button>
          {expanded === 'mobile' && <nav className="ops-dropdown ops-menu-links" aria-label="관리자 메뉴">
            <Link href="/admin" onClick={() => setExpanded(null)}>대시보드</Link>
            {adminGroups.map(group => (
              <div key={group.title} className="ops-mobile-group">
                <p>{group.title}</p>
                {group.items.map(item => (
                  <Link key={item.id} href={itemPath(item.id)}
                    aria-current={item.id === active?.id ? 'page' : undefined} onClick={() => setExpanded(null)}>
                    <AdminIcon name={item.id} />{item.title}
                  </Link>
                ))}
              </div>
            ))}
          </nav>}
        </div>
      </div>
    </header>
  );
}

export function AdminBreadcrumb() {
  const pathname = usePathname();
  const active = getActiveItem(pathname);
  if (!active) return null;
  const path = itemPath(active.id);
  const subpage = pathname !== path;
  const subpageLabel = pathname.endsWith('/create') ? '상품 등록'
    : pathname.endsWith('/edit') ? '상품 수정' : '주문 상세';
  return (
    <nav className="ops-breadcrumb" aria-label="현재 위치">
      <Link href="/admin">대시보드</Link>
      <AdminIcon name="right" />
      {subpage ? <Link href={path}>{active.title}</Link> : <span aria-current="page">{active.title}</span>}
      {subpage && <><AdminIcon name="right" /><span aria-current="page">{subpageLabel}</span></>}
    </nav>
  );
}
