export type IssueCategory = 'pothole' | 'garbage' | 'water_leakage' | 'damaged_streetlight';
export type IssueStatus = 'pending' | 'in_progress' | 'resolved';

export interface Issue {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: IssueCategory;
  severity: number;
  status: IssueStatus;
  latitude: number;
  longitude: number;
  address: string | null;
  image_url: string | null;
  video_url: string | null;
  ai_confidence: number;
  verification_count: number;
  created_at: string;
  updated_at: string;
  reporter?: Profile;
  verified_by_me?: boolean;
}

export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  points: number;
  issues_reported: number;
  issues_resolved: number;
  created_at: string;
}

export interface Badge {
  id: string;
  user_id: string;
  badge_type: string;
  earned_at: string;
}

export interface StatusUpdate {
  id: string;
  issue_id: string;
  user_id: string;
  old_status: IssueStatus | null;
  new_status: IssueStatus;
  note: string | null;
  created_at: string;
  author?: Profile;
  issue?: { title: string };
}

export const CATEGORY_META: Record<IssueCategory, { label: string; color: string; icon: string; gradient: string }> = {
  pothole: { label: 'Pothole', color: '#f97316', icon: 'Construction', gradient: 'from-orange-500 to-amber-600' },
  garbage: { label: 'Garbage', color: '#84cc16', icon: 'Trash2', gradient: 'from-lime-500 to-green-600' },
  water_leakage: { label: 'Water Leakage', color: '#06b6d4', icon: 'Droplets', gradient: 'from-cyan-500 to-blue-600' },
  damaged_streetlight: { label: 'Damaged Streetlight', color: '#f59e0b', icon: 'Lightbulb', gradient: 'from-amber-500 to-orange-600' },
};

export const STATUS_META: Record<IssueStatus, { label: string; color: string; bg: string; dot: string }> = {
  pending: { label: 'Pending', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30', dot: 'bg-amber-500' },
  in_progress: { label: 'In Progress', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30', dot: 'bg-blue-500' },
  resolved: { label: 'Resolved', color: 'text-brand-600 dark:text-brand-400', bg: 'bg-brand-100 dark:bg-brand-900/30', dot: 'bg-brand-500' },
};

export const BADGE_META: Record<string, { label: string; icon: string; color: string; description: string; threshold: (p: Profile) => boolean }> = {
  first_report: { label: 'First Report', icon: 'Flag', color: '#3b82f6', description: 'Reported your first issue', threshold: (p) => p.issues_reported >= 1 },
  active_reporter: { label: 'Active Reporter', icon: 'FileText', color: '#8b5cf6', description: 'Reported 5 issues', threshold: (p) => p.issues_reported >= 5 },
  community_guardian: { label: 'Community Guardian', icon: 'Shield', color: '#f59e0b', description: 'Reported 10 issues', threshold: (p) => p.issues_reported >= 10 },
  problem_solver: { label: 'Problem Solver', icon: 'CheckCircle', color: '#10b981', description: 'Resolved 3 issues', threshold: (p) => p.issues_resolved >= 3 },
  fix_it_master: { label: 'Fix-It Master', icon: 'Award', color: '#ef4444', description: 'Resolved 10 issues', threshold: (p) => p.issues_resolved >= 10 },
  point_collector: { label: 'Point Collector', icon: 'Star', color: '#f97316', description: 'Earned 100 points', threshold: (p) => p.points >= 100 },
  community_champion: { label: 'Community Champion', icon: 'Trophy', color: '#eab308', description: 'Earned 500 points', threshold: (p) => p.points >= 500 },
};

export function severityLabel(score: number): { label: string; color: string } {
  if (score <= 3) return { label: 'Low', color: 'text-brand-600 dark:text-brand-400' };
  if (score <= 6) return { label: 'Medium', color: 'text-amber-600 dark:text-amber-400' };
  if (score <= 8) return { label: 'High', color: 'text-orange-600 dark:text-orange-400' };
  return { label: 'Critical', color: 'text-red-600 dark:text-red-400' };
}
