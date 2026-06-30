import { Flag, FileText, Shield, CheckCircle, Award, Star, Trophy, Lock } from 'lucide-react';
import { BADGE_META } from '../lib/types';

const ICONS: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  Flag, FileText, Shield, CheckCircle, Award, Star, Trophy,
};

interface BadgesPanelProps {
  earnedBadges: string[];
}

export default function BadgesPanel({ earnedBadges }: BadgesPanelProps) {
  const badgeKeys = Object.keys(BADGE_META);

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-ink-800/60 border border-ink-100 dark:border-ink-700/50">
      <h3 className="text-lg font-display font-bold text-ink-900 dark:text-white mb-4">Achievements</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {badgeKeys.map((key) => {
          const meta = BADGE_META[key];
          const earned = earnedBadges.includes(key);
          const Icon = ICONS[meta.icon] || Star;
          return (
            <div
              key={key}
              className={`relative p-4 rounded-xl text-center transition-all ${
                earned
                  ? 'bg-gradient-to-br from-white to-brand-50 dark:from-ink-700 dark:to-ink-800 border-2 border-brand-300 dark:border-brand-600'
                  : 'bg-ink-50 dark:bg-ink-900/40 border-2 border-transparent opacity-60'
              }`}
            >
              <div
                className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${
                  earned ? 'shadow-lg' : ''
                }`}
                style={{
                  background: earned ? `${meta.color}20` : 'rgba(0,0,0,0.05)',
                  border: earned ? `2px solid ${meta.color}` : '2px solid transparent',
                }}
              >
                {earned ? (
                  <Icon className="w-6 h-6" style={{ color: meta.color }} />
                ) : (
                  <Lock className="w-5 h-5 text-ink-400" />
                )}
              </div>
              <p className={`text-xs font-semibold ${earned ? 'text-ink-800 dark:text-ink-100' : 'text-ink-400'}`}>
                {meta.label}
              </p>
              <p className="text-[10px] text-ink-400 dark:text-ink-500 mt-1 leading-tight">
                {meta.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
