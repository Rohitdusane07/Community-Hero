import { useState, useEffect, useCallback } from 'react';
import { Map, LayoutDashboard, Trophy, Plus, Shield, Sun, Moon, Loader2, LogOut, ListFilter, Search } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { supabase } from '../lib/supabase';
import type { Issue, IssueCategory, IssueStatus, Profile } from '../lib/types';
import IssueMap from './IssueMap';
import IssueCard from './IssueCard';
import IssueDetail from './IssueDetail';
import ReportForm from './ReportForm';
import Dashboard from './Dashboard';
import Leaderboard from './Leaderboard';

import { useToast } from './Toast';

type Page = 'map' | 'dashboard' | 'leaderboard';

export default function AppShell() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  // Auto-award badges when profile stats change
  const checkAndAwardBadges = useCallback(async (p: Profile) => {
    const { BADGE_META } = await import('../lib/types');
    const earnedKeys = Object.entries(BADGE_META)
      .filter(([, meta]) => meta.threshold(p))
      .map(([key]) => key);
    if (earnedKeys.length === 0) return;

    // Fetch already-earned badges
    const { data: existing } = await supabase.from('badges').select('badge_type').eq('user_id', p.id);
    const existingSet = new Set((existing || []).map((b: any) => b.badge_type));
    const newBadges = earnedKeys.filter((k) => !existingSet.has(k));
    if (newBadges.length === 0) return;

    await supabase.from('badges').insert(newBadges.map((bt) => ({ user_id: p.id, badge_type: bt })));
    newBadges.forEach((bt) => {
      showToast(`Badge earned: ${BADGE_META[bt].label}!`, 'success');
    });
  }, [showToast]);

  const [page, setPage] = useState<Page>('map');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [filterStatus, setFilterStatus] = useState<IssueStatus | 'all'>('all');
  const [filterCat, setFilterCat] = useState<IssueCategory | 'all'>('all');
  const [search, setSearch] = useState('');

  // Load issues with reporter profile and user's verification status
  const loadIssues = useCallback(async () => {
    const { data } = await supabase
      .from('issues')
      .select('*, reporter:profiles(username, avatar_url)')
      .order('created_at', { ascending: false });
    
    // Fetch current user's verifications to mark verified_by_me
    let verifiedIds = new Set<string>();
    if (user) {
      const { data: verifs } = await supabase
        .from('issue_verifications')
        .select('issue_id')
        .eq('user_id', user.id);
      if (verifs) verifiedIds = new Set(verifs.map((v: any) => v.issue_id));
    }
    
    const issues = ((data as any) || []).map((issue: any) => ({
      ...issue,
      verified_by_me: verifiedIds.has(issue.id),
    }));
    setIssues(issues);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    loadIssues();

    // Real-time subscription for issue changes — subscribe once
    const channel = supabase
      .channel('issues-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issues' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          loadIssues();
          showToast('New issue reported in your area!', 'info');
        } else if (payload.eventType === 'UPDATE') {
          loadIssues();
        } else if (payload.eventType === 'DELETE') {
          setIssues((prev) => prev.filter((i) => i.id !== payload.old.id));
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReportSubmit = async (data: {
    title: string;
    description: string;
    category: IssueCategory;
    severity: number;
    latitude: number;
    longitude: number;
    address: string;
    imageFile: File | null;
    videoFile: File | null;
    aiConfidence: number;
  }) => {
    if (!user) return;

    let imageUrl: string | null = null;
    let videoUrl: string | null = null;

    // Upload image if present
    if (data.imageFile) {
      const ext = data.imageFile.name.split('.').pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('issues')
        .upload(path, data.imageFile);
      if (!upErr) {
        const { data: pub } = supabase.storage.from('issues').getPublicUrl(path);
        imageUrl = pub.publicUrl;
      }
    }

    // Upload video if present
    if (data.videoFile) {
      const ext = data.videoFile.name.split('.').pop() || 'mp4';
      const path = `${user.id}/${Date.now()}_video.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('issues')
        .upload(path, data.videoFile);
      if (!upErr) {
        const { data: pub } = supabase.storage.from('issues').getPublicUrl(path);
        videoUrl = pub.publicUrl;
      }
    }

    // Insert issue — status_update trigger will fire on insert
    const { error } = await supabase.from('issues').insert({
      user_id: user.id,
      title: data.title,
      description: data.description || null,
      category: data.category,
      severity: data.severity,
      status: 'pending',
      latitude: data.latitude,
      longitude: data.longitude,
      address: data.address || null,
      image_url: imageUrl,
      video_url: videoUrl,
      ai_confidence: data.aiConfidence,
    });

    if (error) {
      showToast('Failed to submit report: ' + error.message, 'error');
      return;
    }

    showToast('Issue report submitted! +10 points earned.', 'success');
    await refreshProfile();
    if (profile) await checkAndAwardBadges({ ...profile, issues_reported: profile.issues_reported + 1, points: profile.points + 10 });
    await loadIssues();
    setShowReport(false);
  };

  const filteredIssues = issues.filter((issue) => {
    if (filterStatus !== 'all' && issue.status !== filterStatus) return false;
    if (filterCat !== 'all' && issue.category !== filterCat) return false;
    if (search) {
      const q = search.toLowerCase();
      const haystack = [
        issue.title,
        issue.description,
        issue.address,
        issue.category,
        issue.category.replace('_', ' '),
      ].filter(Boolean).join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const navItems: { key: Page; label: string; icon: typeof Map }[] = [
    { key: 'map', label: 'Map', icon: Map },
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  return (
    <div className="min-h-screen bg-ink-50 dark:bg-ink-950 flex flex-col">
      {/* Top nav */}
      <header className="sticky top-0 z-40 glass border-b border-ink-200/60 dark:border-ink-800/60">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-sm">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-ink-900 dark:text-white hidden sm:block">Community Hero</span>
              <span className="text-[10px] bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded-full font-semibold border border-purple-500/20 shadow-sm flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-blue-500 to-pink-500 animate-pulse" />
                Created by Gemini
              </span>
            </div>
          </div>

          {/* Nav tabs — center */}
          <nav className="flex items-center gap-1 bg-ink-100 dark:bg-ink-800/50 rounded-xl p-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = page === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setPage(item.key)}
                  className={`flex items-center gap-2 px-3 lg:px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? 'bg-white dark:bg-ink-800 text-brand-600 dark:text-brand-400 shadow-sm'
                      : 'text-ink-500 dark:text-ink-400 hover:text-ink-700 dark:hover:text-ink-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:block">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="btn-ghost !p-2"
              title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-ink-100 dark:bg-ink-800/50">
              <div className="w-7 h-7 rounded-full bg-brand-500 flex items-center justify-center text-white text-xs font-bold">
                {profile?.username?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="text-xs">
                <p className="font-semibold text-ink-700 dark:text-ink-200">{profile?.username}</p>
                <p className="text-brand-600 dark:text-brand-400">{profile?.points || 0} pts</p>
              </div>
            </div>

            <button onClick={signOut} className="btn-ghost !p-2" title="Sign out">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-6 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
          </div>
        ) : (
          <>
            {page === 'map' && (
              <div className="space-y-4">
                {/* Filter bar */}
                <div className="card p-4 flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
                    <input
                      type="text"
                      placeholder="Search issues..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="input-field pl-10 py-2 text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <ListFilter className="w-4 h-4 text-ink-400" />
                    <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as any)} className="input-field py-2 text-sm w-auto">
                      <option value="all">All Status</option>
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <select value={filterCat} onChange={(e) => setFilterCat(e.target.value as any)} className="input-field py-2 text-sm w-auto">
                      <option value="all">All Categories</option>
                      <option value="pothole">Pothole</option>
                      <option value="garbage">Garbage</option>
                      <option value="water_leakage">Water Leakage</option>
                      <option value="damaged_streetlight">Damaged Streetlight</option>
                    </select>
                  </div>
                </div>

                {/* Map + sidebar layout */}
                <div className="grid lg:grid-cols-5 gap-4">
                  <div className="lg:col-span-3 card overflow-hidden h-[480px]">
                    <IssueMap
                      issues={filteredIssues}
                      onIssueClick={(issue) => setSelectedIssue(issue)}
                      selectedIssueId={selectedIssue?.id}
                      zoom={12}
                    />
                  </div>

                  <div className="lg:col-span-2 space-y-3 max-h-[480px] overflow-y-auto">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="font-display font-bold text-ink-900 dark:text-white">
                        {filteredIssues.length} {filteredIssues.length === 1 ? 'Issue' : 'Issues'}
                      </h2>
                    </div>
                    {filteredIssues.length === 0 ? (
                      <div className="card p-8 text-center text-ink-400 dark:text-ink-500">
                        No issues found. {search || filterStatus !== 'all' || filterCat !== 'all' ? 'Try changing filters.' : 'Be the first to report!'}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredIssues.slice(0, 12).map((issue) => (
                          <IssueCard key={issue.id} issue={issue} onClick={() => setSelectedIssue(issue)} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* All issues grid */}
                <div>
                  <h2 className="font-display font-bold text-ink-900 dark:text-white mb-3 mt-6">All Reports</h2>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredIssues.map((issue) => (
                      <IssueCard key={issue.id} issue={issue} onClick={() => setSelectedIssue(issue)} />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {page === 'dashboard' && <Dashboard issues={issues} />}

            {page === 'leaderboard' && <Leaderboard />}
          </>
        )}
      </main>

      {/* Floating action button */}
      <button
        onClick={() => setShowReport(true)}
        className="fixed bottom-6 right-6 z-30 w-14 h-14 rounded-2xl bg-brand-500 text-white shadow-lg hover:bg-brand-600 active:scale-95 transition-all flex items-center justify-center group"
        title="Report issue"
      >
        <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
        <span className="absolute inset-0 rounded-2xl bg-brand-400 animate-pulse-ring opacity-0 group-hover:opacity-100" />
      </button>

      {/* Modals */}
      {showReport && <ReportForm onSubmit={handleReportSubmit} onClose={() => setShowReport(false)} />}
      {selectedIssue && (
        <IssueDetail
          issue={selectedIssue}
          onClose={() => setSelectedIssue(null)}
          onStatusChange={() => { loadIssues(); refreshProfile().then(() => { if (profile) checkAndAwardBadges(profile); }); }}
        />
      )}
    </div>
  );
}
