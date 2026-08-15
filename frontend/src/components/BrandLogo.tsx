/**
 * Temporary brand placeholder for OFFSITE Studio ERP.
 *
 * Until the client supplies a final logo, use a simple typographic
 * wordmark with a minimal geometric mark. This component is the single
 * place to swap in the real logo later — see 00-FRONTEND-MASTER.md §7.
 */

export function OffsiteMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect x="3" y="3" width="26" height="26" stroke="currentColor" strokeWidth="2" />
      <rect x="10.5" y="10.5" width="11" height="11" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.5 7.5l17 17" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

interface BrandLogoProps {
  /** Text color treatment. `light` is for dark surfaces (navy sidebar). */
  tone?: 'light' | 'dark';
  /** Show the "Studio ERP" subtitle. */
  showSubtitle?: boolean;
}

export function BrandLogo({ tone = 'dark', showSubtitle = true }: BrandLogoProps) {
  const text = tone === 'light' ? 'text-white' : 'text-ink';
  const sub = tone === 'light' ? 'text-white/60' : 'text-muted';

  return (
    <div className="flex items-center gap-3">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
          tone === 'light' ? 'bg-white/10 text-white' : 'bg-navy text-white'
        }`}
      >
        <OffsiteMark className="h-5 w-5" />
      </span>
      <span className="flex flex-col">
        <span className={`text-base font-semibold leading-tight tracking-tight ${text}`}>OFFSITE</span>
        {showSubtitle && <span className={`text-xs leading-tight ${sub}`}>Studio ERP</span>}
      </span>
    </div>
  );
}
