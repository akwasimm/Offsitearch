import { Loader2 } from 'lucide-react';

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-text-secondary">
      <Loader2 className="h-6 w-6 animate-spin" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-7 w-48 animate-pulse rounded bg-graphite/10" />
      <div className="h-4 w-72 animate-pulse rounded bg-graphite/10" />
      <div className="h-32 animate-pulse rounded-xl bg-graphite/10" />
    </div>
  );
}
