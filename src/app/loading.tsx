export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--color-fc-bg)] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-3 border-[var(--color-fc-gray-light)] border-t-[var(--color-fc-primary)]" />
        <p className="text-sm font-semibold text-[var(--color-fc-gray-mid)]">Chargement...</p>
      </div>
    </div>
  );
}
