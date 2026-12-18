export default function Footer() {
  return (
    <footer className="mt-16 border-t border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <span className="font-semibold text-zinc-800">FirstDrop</span> —
          Voluntary emergency blood coordination. No paid donations allowed
          under India&apos;s National Blood Policy.
        </p>
        <p className="text-zinc-400">
          Demo seed data loaded locally. Always confirm admission with the
          hospital blood bank before traveling.
        </p>
      </div>
    </footer>
  );
}
