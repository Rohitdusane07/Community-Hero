import { useEffect, useState } from 'react';
import { X, MapPin, Clock, Sparkles, Loader2, Activity, Check, ThumbsUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Issue, StatusUpdate, IssueStatus } from '../lib/types';
import { CategoryBadge, StatusBadge, SeverityMeter } from './Badges';
import { useAuth } from '../lib/auth';
import { useToast } from './Toast';

interface IssueDetailProps {
  issue: Issue;
  onClose: () => void;
  onStatusChange: () => void;
}

const STATUS_FLOW: IssueStatus[] = ['pending', 'in_progress', 'resolved'];

const STATUS_LABELS: Record<IssueStatus, string> = {
  pending: 'Start working',
  in_progress: 'Mark resolved',
  resolved: 'Reopen',
};

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString();
}

export default function IssueDetail({ issue, onClose, onStatusChange }: IssueDetailProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [updates, setUpdates] = useState<StatusUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(issue.verified_by_me || false);
  const [verifyCount, setVerifyCount] = useState(issue.verification_count || 0);
  // Track current status locally so the UI updates immediately after a change
  const [currentStatus, setCurrentStatus] = useState<IssueStatus>(issue.status);

  useEffect(() => {
    setCurrentStatus(issue.status);
    setVerified(issue.verified_by_me || false);
    setVerifyCount(issue.verification_count || 0);
    loadUpdates();
  }, [issue.id, issue.status, issue.verification_count, issue.verified_by_me]);

  const loadUpdates = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('status_updates')
      .select('*, author:profiles(username, avatar_url), issue:issues(title)')
      .eq('issue_id', issue.id)
      .order('created_at', { ascending: false });
    setUpdates((data as any) || []);
    setLoading(false);
  };

  const advanceStatus = async () => {
    if (!user) return;
    const currentIndex = STATUS_FLOW.indexOf(currentStatus);
    const nextStatus = STATUS_FLOW[(currentIndex + 1) % STATUS_FLOW.length];

    setUpdating(true);
    try {
      // Insert status update record
      const { error: insertErr } = await supabase.from('status_updates').insert({
        issue_id: issue.id,
        user_id: user.id,
        old_status: currentStatus,
        new_status: nextStatus,
        note: null,
      });
      if (insertErr) throw insertErr;

      // Update issue status
      const { error: updateErr } = await supabase
        .from('issues')
        .update({ status: nextStatus })
        .eq('id', issue.id);
      if (updateErr) throw updateErr;

      setCurrentStatus(nextStatus);
      showToast(`Issue marked as ${nextStatus.replace('_', ' ')}`, 'success');
      onStatusChange();
      loadUpdates();
    } catch {
      showToast('Failed to update status.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const toggleVerification = async () => {
    if (!user) return;
    setVerifying(true);
    try {
      if (verified) {
        await supabase.from('issue_verifications').delete().eq('issue_id', issue.id).eq('user_id', user.id);
        setVerified(false);
        setVerifyCount((c) => Math.max(0, c - 1));
      } else {
        await supabase.from('issue_verifications').insert({ issue_id: issue.id, user_id: user.id });
        setVerified(true);
        setVerifyCount((c) => c + 1);
        showToast('Issue verified! Thanks for confirming.', 'success');
      }
    } catch {
      showToast('Failed to verify issue.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header image */}
        <div className="relative">
          {issue.image_url ? (
            <img src={issue.image_url} alt={issue.title} className="w-full h-56 object-cover rounded-t-2xl" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent rounded-t-2xl" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-5 right-5 flex items-center gap-2 flex-wrap">
            <CategoryBadge category={issue.category} size="sm" />
            <StatusBadge status={currentStatus} />
          </div>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <h2 className="text-2xl font-display font-bold text-ink-900 dark:text-white mb-1">{issue.title}</h2>
            <div className="flex flex-wrap items-center gap-4 text-sm text-ink-500 dark:text-ink-400">
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {issue.address || `${issue.latitude.toFixed(4)}, ${issue.longitude.toFixed(4)}`}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {timeAgo(issue.created_at)}
              </span>
            </div>
          </div>

          {issue.video_url && (
            <div className="rounded-xl overflow-hidden bg-black">
              <video src={issue.video_url} controls className="w-full max-h-64" />
            </div>
          )}

          {issue.description && (
            <p className="text-ink-600 dark:text-ink-300 leading-relaxed">{issue.description}</p>
          )}

          {/* AI Analysis */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-brand-50 to-brand-100/50 dark:from-brand-900/20 dark:to-brand-900/10 border border-brand-100 dark:border-brand-900/40">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-brand-500 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-brand-700 dark:text-brand-300 text-sm">AI Analysis</span>
              <span className="ml-auto text-xs font-medium text-brand-600 dark:text-brand-400">{Math.round(issue.ai_confidence * 100)}% confidence</span>
            </div>
            <SeverityMeter score={issue.severity} />
          </div>

          {/* Community Verification */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-ink-50 dark:bg-ink-800/50 border border-ink-100 dark:border-ink-700/50">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${verified ? 'bg-brand-500 text-white' : 'bg-ink-200 dark:bg-ink-700 text-ink-500'}`}>
                <ThumbsUp className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-ink-800 dark:text-ink-100 text-sm">Community Verification</p>
                <p className="text-xs text-ink-500 dark:text-ink-400">{verifyCount} {verifyCount === 1 ? 'person has' : 'people have'} confirmed this issue</p>
              </div>
            </div>
            {user && user.id !== issue.user_id && (
              <button
                onClick={toggleVerification}
                disabled={verifying}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${verified ? 'bg-brand-500 text-white' : 'bg-white dark:bg-ink-700 text-ink-700 dark:text-ink-200 border border-ink-200 dark:border-ink-600 hover:border-brand-400'}`}
              >
                {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : verified ? 'Verified' : 'Verify'}
              </button>
            )}
          </div>

          {/* Status update button */}
          {user && (
            <button
              onClick={advanceStatus}
              disabled={updating}
              className="btn-primary w-full"
            >
              {updating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
              {updating ? 'Updating...' : STATUS_LABELS[currentStatus]}
            </button>
          )}

          {/* Timeline */}
          <div>
            <h3 className="font-display font-bold text-ink-900 dark:text-white mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4" /> Status Timeline
            </h3>
            {loading ? (
              <div className="space-y-2">
                {[0, 1].map((i) => <div key={i} className="h-16 rounded-xl skeleton" />)}
              </div>
            ) : updates.length === 0 ? (
              <div className="text-center py-6 text-sm text-ink-400 dark:text-ink-500">
                No status updates yet. Be the first to update!
              </div>
            ) : (
              <div className="space-y-3">
                {updates.map((u, i) => (
                  <div key={u.id} className="relative pl-8">
                    {i < updates.length - 1 && (
                      <div className="absolute left-[11px] top-6 bottom-0 w-0.5 bg-ink-100 dark:bg-ink-800" />
                    )}
                    <div className={`absolute left-0 top-1 w-5 h-5 rounded-full flex items-center justify-center ${
                      u.new_status === 'resolved' ? 'bg-brand-100 dark:bg-brand-900/40' :
                      u.new_status === 'in_progress' ? 'bg-blue-100 dark:bg-blue-900/40' :
                      'bg-amber-100 dark:bg-amber-900/40'
                    }`}>
                      <div className={`w-2 h-2 rounded-full ${
                        u.new_status === 'resolved' ? 'bg-brand-500' :
                        u.new_status === 'in_progress' ? 'bg-blue-500' : 'bg-amber-500'
                      }`} />
                    </div>
                    <div className="bg-ink-50 dark:bg-ink-800/50 rounded-xl p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-ink-700 dark:text-ink-200 capitalize">
                          {u.new_status.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-ink-400">{timeAgo(u.created_at)}</span>
                      </div>
                      <div className="text-xs text-ink-500 dark:text-ink-400">
                        {u.old_status ? (
                          <>Changed from <span className="capitalize">{u.old_status.replace('_', ' ')}</span></>
                        ) : (
                          <>Initial status</>
                        )}
                        {u.author && <span> by {u.author.username}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
