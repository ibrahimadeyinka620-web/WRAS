export function SafetyBanner() {
  return (
    <aside
      role="note"
      aria-label="Safety Notice"
      className="sticky top-0 z-50 bg-amber-500 text-slate-950 border-b border-amber-600/30 px-4 py-2 text-center text-xs sm:text-sm font-bold tracking-wider uppercase shadow-xs select-none"
    >
      <div className="max-w-6xl mx-auto flex items-center justify-center gap-2">
        <span>DEMO DATA — NOT FOR REAL PATIENTS</span>
      </div>
    </aside>
  );
}
