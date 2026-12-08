import { SEVERITY_META, SeverityLevel } from '../types/triage';

interface SeverityLabelProps {
  severity: SeverityLevel;
  compact?: boolean;
}

export function SeverityLabel({ severity, compact = false }: SeverityLabelProps) {
  const meta = SEVERITY_META[severity];
  return (
    <span className={`inline-flex items-center gap-1.5 font-medium ${meta.textClass} whitespace-nowrap`}>
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotHex }}
        aria-hidden="true"
      />
      <span className="font-mono tabular-nums">{severity}</span>
      <span aria-hidden="true">·</span>
      <span>{meta.label}</span>
      {!compact && <span className="text-slate-400 font-normal">({meta.colorName})</span>}
    </span>
  );
}
