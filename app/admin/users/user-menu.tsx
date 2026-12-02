'use client';

import { useRouter } from 'next/navigation';

export function UserMenu({ showReviews }: { showReviews: boolean }) {
  const router = useRouter();

  return (
    <div className="ops-mobile-only ops-user-menu">
      <select aria-label="사용자 관리 메뉴" value={showReviews ? 'reviews' : 'users'}
        onChange={event => router.push(event.target.value === 'reviews' ? '/admin/users?status=pending' : '/admin/users')}>
        <option value="users">사용자 목록</option>
        <option value="reviews">사업자 심사</option>
      </select>
    </div>
  );
}
