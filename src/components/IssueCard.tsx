import { CATEGORY_META, type Issue } from '../lib/types';
import { CategoryBadge, StatusBadge, SeverityMeter } from './Badges';
import { Construction, Trash2, Droplets, Lightbulb, MapPin, Clock, User as UserIcon, ThumbsUp, Video } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Construction, Trash2, Droplets, Lightbulb,
};

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

export default function IssueCard({ issue, onClick }: { issue: Issue; onClick?: () => void }) {
  const meta = CATEGORY_META[issue.category];
  const Icon = ICON_MAP[meta.icon];

  return (
    <button
      onClick={onClick}
      className="group text-left w-full card overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
    >
      {issue.image_url ? (
        <div className="relative h-44 overflow-hidden">
          <img src={issue.image_url} alt={issue.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          {issue.video_url && (
            <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center">
              <Video className="w-3.5 h-3.5 text-white" />
            </div>
          )}
          <div className="absolute top-3 left-3">
            <CategoryBadge category={issue.category} size="sm" />
          </div>
          <div className="absolute bottom-3 left-3">
            <StatusBadge status={issue.status} />
          </div>
          {issue.verification_count > 0 && (
            <div className="absolute bottom-3 right-3 flex items-center gap-1 px-2 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-white text-xs font-medium">
              <ThumbsUp className="w-3 h-3" />
              {issue.verification_count}
            </div>
          )}
        </div>
      ) : (
        <div className={`relative h-32 bg-gradient-to-br ${meta.gradient} flex items-center justify-center overflow-hidden`}>
          <Icon className="w-16 h-16 text-white/30" />
          {issue.video_url && (
            <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
              <Video className="w-3.5 h-3.5 text-white" />
            </div>
          )}
          <div className="absolute top-3 left-3">
            <CategoryBadge category={issue.category} size="sm" />
          </div>
          <div className="absolute bottom-3 left-3">
            <StatusBadge status={issue.status} />
          </div>
          {issue.verification_count > 0 && (
            <div className="absolute bottom-3 right-3 flex items-center gap-1 px-2 py-1 rounded-lg bg-white/20 backdrop-blur-sm text-white text-xs font-medium">
              <ThumbsUp className="w-3 h-3" />
              {issue.verification_count}
            </div>
          )}
        </div>
      )}

      <div className="p-5">
        <h3 className="font-display font-bold text-ink-900 dark:text-white mb-1 line-clamp-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
          {issue.title}
        </h3>

        {issue.description && (
          <p className="text-sm text-ink-500 dark:text-ink-400 line-clamp-2 mb-3">{issue.description}</p>
        )}

        <div className="mb-3">
          <SeverityMeter score={issue.severity} compact />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-ink-400 dark:text-ink-500">
          <span className="flex items-center gap-1 min-w-0">
            <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">{issue.address || `${issue.latitude.toFixed(3)}, ${issue.longitude.toFixed(3)}`}</span>
          </span>
          <span className="flex items-center gap-1 flex-shrink-0">
            <Clock className="w-3.5 h-3.5" />
            {timeAgo(issue.created_at)}
          </span>
        </div>

        {issue.reporter && (
          <div className="mt-3 pt-3 border-t border-ink-100 dark:border-ink-800 flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center">
              <UserIcon className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            </div>
            <span className="text-xs text-ink-500 dark:text-ink-400">by {issue.reporter.username}</span>
          </div>
        )}
      </div>
    </button>
  );
}
