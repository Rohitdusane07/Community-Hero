import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../lib/types';
import { Trophy, Medal, Award, Loader2, Star, TrendingUp } from 'lucide-react';
import { useAuth } from '../lib/auth';
import BadgesPanel from './BadgesPanel';

export default function Leaderboard() {
  const { profile } = useAuth();
  const [leaders, setLeaders] = useState<Profile[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  useEffect(() => {
    if (profile) loadBadges();
  }, [profile?.id]);

  const loadBadges = async () => {
    if (!profile) return;
    const { data } = await supabase.from('badges').select('badge_type').eq('user_id', profile.id);
    setEarnedBadges((data || []).map((b: any) => b.badge_type));
  };

  const loadLeaderboard = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('points', { ascending: false })
      .limit(10);
    setLeaders((data as Profile[]) || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  const getRankIcon = (index: number) => {
    if (index === 0) return <Trophy className="w-5 h-5 text-yellow-500" />;
    if (index === 1) return <Medal className="w-5 h-5 text-slate-400" />;
    if (index === 2) return <Award className="w-5 h-5 text-amber-700" />;
    return <span className="text-sm font-bold text-ink-400 w-5 text-center">{index + 1}</span>;
  };

  const getRankBg = (index: number) => {
    if (index === 0) return 'from-yellow-400/20 to-amber-500/10 border-yellow-300/30 dark:border-yellow-700/30';
    if (index === 1) return 'from-slate-300/20 to-slate-400/10 border-slate-300/30 dark:border-slate-600/30';
    if (index === 2) return 'from-amber-600/20 to-amber-700/10 border-amber-400/30 dark:border-amber-700/30';
    return 'from-ink-50 to-ink-100/50 border-ink-200 dark:from-ink-800/50 dark:to-ink-800/20 dark:border-ink-700';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-bold text-ink-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-500" /> Community Leaderboard
          </h2>
          <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">Top contributors making a difference</p>
        </div>
      </div>

      {/* Your rank card */}
      {profile && (
        <>
          <div className="card p-5 bg-gradient-to-r from-brand-500/10 to-brand-600/5 border-brand-200 dark:border-brand-900/40">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-brand-500 flex items-center justify-center text-white font-bold text-lg">
                {leaders.findIndex((l) => l.id === profile.id) + 1 || '—'}
              </div>
              <div className="flex-1">
                <p className="text-sm text-brand-600 dark:text-brand-400 font-medium">Your rank</p>
                <p className="font-display font-bold text-ink-900 dark:text-white">{profile.username}</p>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 justify-end">
                  <Star className="w-4 h-4 text-yellow-500" />
                  <span className="text-2xl font-bold text-ink-900 dark:text-white">{profile.points}</span>
                </div>
                <p className="text-xs text-ink-400">{profile.issues_reported} reported · {profile.issues_resolved} resolved</p>
              </div>
            </div>
          </div>

          <BadgesPanel earnedBadges={earnedBadges} />
        </>
      )}

      {/* Leaderboard list */}
      <div className="space-y-2">
        {leaders.length === 0 ? (
          <div className="card p-8 text-center text-ink-400 dark:text-ink-500">
            No contributors yet. Be the first!
          </div>
        ) : (
          leaders.map((leader, i) => (
            <div
              key={leader.id}
              className={`card bg-gradient-to-r ${getRankBg(i)} p-4 animate-fade-in-up flex items-center gap-4`}
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex items-center justify-center w-8 flex-shrink-0">
                {getRankIcon(i)}
              </div>

              <div className="w-10 h-10 rounded-full bg-ink-200 dark:bg-ink-700 flex items-center justify-center font-bold text-ink-600 dark:text-ink-300 flex-shrink-0">
                {leader.username.charAt(0).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-semibold text-ink-900 dark:text-white truncate">{leader.username}</p>
                <p className="text-xs text-ink-400">{leader.issues_reported} reported</p>
              </div>

              <div className="flex items-center gap-4 flex-shrink-0">
                <div className="text-center">
                  <p className="text-xs text-ink-400">Resolved</p>
                  <p className="text-sm font-bold text-brand-600 dark:text-brand-400 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />{leader.issues_resolved}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-ink-400">Points</p>
                  <p className="text-sm font-bold text-yellow-600 dark:text-yellow-500 flex items-center gap-1">
                    <Star className="w-3 h-3" />{leader.points}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
