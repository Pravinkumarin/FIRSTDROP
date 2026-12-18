export default function BloodBadge({ group, size = "md" }) {
  const isRare = group === "O-" || group === "AB-" || group === "B-" || group === "A-";

  const sizeClasses =
    size === "lg"
      ? "h-12 w-12 text-base font-bold rounded-xl"
      : size === "sm"
        ? "h-7 min-w-8 px-1.5 text-xs font-semibold rounded-md"
        : "h-10 w-10 text-sm font-bold rounded-lg";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-mono tabular-nums tracking-tight ${sizeClasses} ${
        isRare
          ? "bg-red-700 text-white"
          : "border border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {group}
    </span>
  );
}
