'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AdminIcon } from './icons';
import { adminGroups } from './modules';

export default function AdminPage() {
  const [search, setSearch] = useState('');
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)');
    function clearSearchOnMobile(event: MediaQueryListEvent) {
      if (!event.matches) setSearch('');
    }

    desktop.addEventListener('change', clearSearchOnMobile);
    return () => desktop.removeEventListener('change', clearSearchOnMobile);
  }, []);

  const term = search.trim().toLocaleLowerCase('ko-KR');
  const groups = adminGroups.map(group => ({
    ...group,
    items: group.items.filter(item => `${group.title} ${item.title} ${item.description}`.toLocaleLowerCase('ko-KR').includes(term)),
  })).filter(group => group.items.length > 0);

  return (
    <div className="ops-dashboard">
      <div className="ops-dashboard-heading">
        <h1>관리자 대시보드</h1>
        <div className="ops-search">
          <AdminIcon name="search" />
          <input aria-label="메뉴 검색" type="search" placeholder="메뉴 검색..." value={search}
            onChange={event => setSearch(event.target.value)} />
        </div>
      </div>
      <div className="ops-groups">
        {groups.map(group => (
          <section className="ops-group" key={group.title}>
            <div className="ops-group-heading">
              <h2>{group.title}</h2>
              <p>{group.description}</p>
            </div>
            <div className="ops-cards">
              {group.items.map(item => (
                <article className="ops-card" key={item.id}>
                  <Link className="ops-card-link" href={`/admin/${item.id}`} aria-label={item.title} />
                  <span className="ops-card-icon"><AdminIcon name={item.id} /></span>
                  <h3>{item.title}</h3>
                  <Link className="ops-manage" href={`/admin/${item.id}`} aria-label={`${item.title} 관리하기`}>
                    관리하기 <span aria-hidden="true">→</span>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        ))}
        {!groups.length && <p className="ops-empty-search" role="status">검색 결과가 없습니다.</p>}
      </div>
    </div>
  );
}
