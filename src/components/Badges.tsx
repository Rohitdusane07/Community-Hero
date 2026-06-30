import { CATEGORY_META, STATUS_META, severityLabel, type IssueCategory, type IssueStatus } from '../lib/types';
import { Construction, Trash2, Droplets, Lightbulb } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Construction, Trash2, Droplets, Lightbulb,
};

export function CategoryBadge({ category, size = 'md' }: { category: IssueCategory; size?: 'sm' | 'md' }) {
  const meta = CATEGORY_META[category];
  const Icon = ICON_MAP[meta.icon];
  const sizeClass = size === 'sm' ? 'text-xs px-2 py-1 gap-1' : 'text-sm px-3 py-1.5 gap-1.5';
  return (
    <span className={`inline-flex items-center rounded-lg font-semibold ${sizeClass}`} style={{ backgroundColor: `${meta.color}20`, color: meta.color }}>
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} />
      {meta.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: IssueStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${meta.bg} ${meta.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} ${status !== 'resolved' ? 'animate-pulse' : ''}`} />
      {meta.label}
    </span>
  );
}

export function SeverityMeter({ score, compact }: { score: number; compact?: boolean }) {
  const { label, color } = severityLabel(score);
  const segments = Array.from({ length: 10 }, (_, i) => i < score);

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <span className={`text-xs font-bold ${color}`}>{score}/10</span>
        <span className={`text-[10px] uppercase tracking-wide ${color} font-semibold`}>{label}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-ink-500 dark:text-ink-400">AI Severity Score</span>
        <span className={`text-sm font-bold ${color}`}>{score}/10 — {label}</span>
      </div>
      <div className="flex gap-0.5">
        {segments.map((filled, i) => (
          <div
            key={i}
            className={`h-2 flex-1 rounded-full transition-colors duration-300 ${filled ? getSegColor(i) : 'bg-ink-200 dark:bg-ink-700'}`}
            style={filled ? { animationDelay: `${i * 60}ms` } : undefined}
          />
        ))}
      </div>
    </div>
  );
}

function getSegColor(index: number): string {
  if (index < 3) return 'bg-brand-500';
  if (index < 6) return 'bg-amber-500';
  if (index < 8) return 'bg-orange-500';
  return 'bg-red-500';
}
