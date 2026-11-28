import type { Metadata } from 'next';
import './store.css';

export const metadata: Metadata = {
  title: { default: 'REAGE 공식 스토어', template: '%s | REAGE' },
  description: '레아쥬 공식 스토어',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
