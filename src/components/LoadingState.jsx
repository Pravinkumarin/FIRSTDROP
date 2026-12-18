export default function LoadingState({ label = "Loading live records..." }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label={label}>
      <div className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-zinc-100" />
      <div className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-zinc-100" />
      <div className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-zinc-100" />
    </div>
  );
}
