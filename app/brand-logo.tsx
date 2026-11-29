export function BrandLogo({ className, decorative = false }: { className?: string; decorative?: boolean }) {
  return <img src="/reage-logo.png" width={1479} height={324} alt={decorative ? '' : '레아쥬 REAGE'} className={className} />;
}
