// The official Quezon City University seal, served from /public so the app never depends on qcu.edu.ph being up.
export default function Logo({ light = false, compact = false, size = 'md' }: { light?: boolean; compact?: boolean; size?: 'md' | 'lg' }) {
  return (
    <span className="flex items-center gap-3">
      <img src="/qcu-logo.png" alt={compact ? 'Quezon City University' : ''} width={40} height={40}
        className={`${size === 'lg' ? 'h-12 w-12' : 'h-10 w-10'} shrink-0 rounded-full ${light ? 'bg-white p-0.5' : ''}`} />
      {!compact && (
        <span className="leading-tight">
          <span className={`block text-sm font-bold ${light ? 'text-white' : 'text-slate-900'}`}>QCU Library</span>
          <span className={`block text-xs ${light ? 'text-brand-200' : 'text-slate-500'}`}>Quezon City University</span>
        </span>
      )}
    </span>
  );
}
