import type { SVGProps } from 'react';

const icons = {
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10m6 11v-8h6v8',
  menu: 'M4 6h16M4 12h16M4 18h16',
  down: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  search: 'M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 4 4',
  orders: 'M4 7h16l1 13H3L4 7Zm4 3V6a4 4 0 0 1 8 0v4',
  shipping: 'm3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10M7 5l9 4v2',
  products: 'm3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10M7 5l9 4',
  coupons: 'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4V6Zm12 0v2m0 3v2m0 3v2',
  customers: 'M2 12h4l3-8 5 16 3-8h5',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-3-11a4 4 0 0 1 0 8m-3-4a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  'user-x': 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4 2 5 5m0-5-5 5',
  instructors: 'm2 9 10-5 10 5-10 5-10-5Zm4 2v5c3 3 9 3 12 0v-5m4-2v6',
  notices: 'M3 10v4h5l11 5V5L8 10H3Zm4 4 2 6h3l-2-5m12-4v2',
  magazine: 'M5 4h15v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7h2m0 9V4m4 4h7m-7 4h7m-7 4h4',
  gallery: 'M3 5h18v14H3V5Zm0 11 5-5 5 5 3-3 5 5m-6-9h.01',
  banners: 'M6 3h15v14H6V3Zm-3 4v14h14m-11-7 5-5 5 5 2-2 3 3m-5-8h.01',
  popups: 'M3 5h18v14H3V5Zm0 4h18M6 7h.01M9 7h.01',
  faqs: 'M21 11a9 9 0 0 1-9 9H3l2-4a9 9 0 1 1 16-5ZM10 9a2 2 0 0 1 4 0c0 2-2 2-2 4m0 3h.01',
  stores: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
};

export function AdminIcon({ name, ...props }: SVGProps<SVGSVGElement> & { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d={icons[name]} />
    </svg>
  );
}
