export default function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
      <p className="text-sm font-semibold text-zinc-900">{title}</p>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
