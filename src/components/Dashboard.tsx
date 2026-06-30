import { useEffect, useState } from 'react';
import { TrendingUp, CheckCircle2, Clock, AlertTriangle, Flame, MapPin, Loader2, Brain, ArrowUpRight, ArrowDownRight, Activity, Construction, Trash2, Droplets, Lightbulb } from 'lucide-react';
import type { Issue, IssueCategory } from '../lib/types';
import { CATEGORY_META } from '../lib/types';
import IssueMap from './IssueMap';

const CAT_ICONS: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  Construction, Trash2, Droplets, Lightbulb,
};

interface DashboardProps {
  issues: Issue[];
}

interface Prediction {
  category: IssueCategory;
  trend: 'rising' | 'stable' | 'declining';
  change: number;
  predicted: number;
  confidence: number;
  insight: string;
}

function computePredictions(issues: Issue[]): Prediction[] {
  const now = Date.now();
  const weekMs = 7 * 24 * 60 * 60 * 1000;

  return (Object.keys(CATEGORY_META) as IssueCategory[]).map((cat) => {
    const catIssues = issues.filter((i) => i.category === cat);
    const recent = catIssues.filter((i) => now - new Date(i.created_at).getTime() < weekMs).length;
    const older = catIssues.filter((i) => {
      const age = now - new Date(i.created_at).getTime();
      return age >= weekMs && age < weekMs * 2;
    }).length;

    const change = older > 0 ? ((recent - older) / older) * 100 : recent > 0 ? 100 : 0;
    const predicted = Math.round(recent * (1 + change / 100));
    const trend: Prediction['trend'] = change > 15 ? 'rising' : change < -15 ? 'declining' : 'stable';
    const confidence = Math.min(0.95, 0.6 + catIssues.length * 0.03);

    const insights: Record<string, string> = {
      pothole: trend === 'rising' ? 'Expect more pothole reports after rainfall. Prioritize road inspections.' : 'Pothole reports stabilizing. Maintain regular road maintenance.',
      garbage: trend === 'rising' ? 'Waste accumulation increasing. Consider additional collection schedules.' : 'Waste management on track. Current collection frequency adequate.',
      water_leakage: trend === 'rising' ? 'Water leakage uptick detected. Schedule pipe infrastructure audits.' : 'Water infrastructure stable. Continue routine inspections.',
      damaged_streetlight: trend === 'rising' ? 'Streetlight damage rising. Prioritize electrical repairs in affected zones.' : 'Streetlight maintenance stable. No urgent action needed.',
    };

    return { category: cat, trend, change: Math.round(change), predicted: Math.max(0, predicted), confidence, insight: insights[cat] };
  }).filter((p) => p.predicted > 0 || p.change !== 0).sort((a, b) => b.change - a.change);
}

export default function Dashboard({ issues }: DashboardProps) {
  const [hotspots, setHotspots] = useState<Array<{ lat: number; lng: number; area: string; count: number; topCategory: IssueCategory }>>([]);
  const [loadingHot, setLoadingHot] = useState(true);

  useEffect(() => {
    setLoadingHot(true);
    const grid = new Map<string, { lat: number; lng: number; count: number; cats: Record<string, number> }>();
    issues.forEach((issue) => {
      const key = `${issue.latitude.toFixed(2)},${issue.longitude.toFixed(2)}`;
      const existing = grid.get(key);
      if (existing) {
        existing.count++;
        existing.cats[issue.category] = (existing.cats[issue.category] || 0) + 1;
      } else {
        grid.set(key, { lat: issue.latitude, lng: issue.longitude, count: 1, cats: { [issue.category]: 1 } });
      }
    });

    const hs = Array.from(grid.entries())
      .map(([key, val]) => {
        const topCat = (Object.entries(val.cats).sort((a, b) => b[1] - a[1])[0]?.[0] as IssueCategory) || 'pothole';
        return { lat: val.lat, lng: val.lng, area: key, count: val.count, topCategory: topCat };
      })
      .filter((g) => g.count >= 2)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    setHotspots(hs);
    setLoadingHot(false);
  }, [issues]);

  const total = issues.length;
  const resolved = issues.filter((i) => i.status === 'resolved').length;
  const pending = issues.filter((i) => i.status === 'pending').length;
  const inProgress = issues.filter((i) => i.status === 'in_progress').length;
  const critical = issues.filter((i) => i.severity >= 8).length;

  const catBreakdown = (Object.keys(CATEGORY_META) as IssueCategory[]).map((cat) => ({
    cat,
    count: issues.filter((i) => i.category === cat).length,
  }));

  const stats = [
    { label: 'Total Issues', value: total, icon: TrendingUp, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30' },
    { label: 'Resolved', value: resolved, icon: CheckCircle2, color: 'text-brand-600 dark:text-brand-400', bg: 'bg-brand-100 dark:bg-brand-900/30' },
    { label: 'Pending', value: pending, icon: Clock, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30' },
    { label: 'In Progress', value: inProgress, icon: AlertTriangle, color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-100 dark:bg-orange-900/30' },
  ];

  const predictions = computePredictions(issues);
  const maxCat = Math.max(...catBreakdown.map((c) => c.count), 1);
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card p-5 animate-fade-in-up hover:shadow-md transition-shadow" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-ink-500 dark:text-ink-400 mb-1">{stat.label}</p>
                  <p className="text-3xl font-display font-bold text-ink-900 dark:text-white">{stat.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <h3 className="font-display font-bold text-ink-900 dark:text-white mb-4">Resolution Rate</h3>
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8" className="text-ink-100 dark:text-ink-800" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8" className="text-brand-500 transition-all duration-1000" strokeDasharray={`${resolutionRate * 2.51} 251`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl font-bold text-ink-900 dark:text-white">{resolutionRate}%</span>
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Flame className="w-4 h-4 text-red-500" />
                <span className="text-sm font-semibold text-ink-700 dark:text-ink-300">Critical Issues</span>
              </div>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{critical}</p>
              <p className="text-xs text-ink-400">Severity 8+ reported</p>
            </div>
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="font-display font-bold text-ink-900 dark:text-white mb-4">Issues by Category</h3>
          <div className="space-y-3">
            {catBreakdown.map((c) => {
              const meta = CATEGORY_META[c.cat];
              const pct = (c.count / maxCat) * 100;
              return (
                <div key={c.cat} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-ink-600 dark:text-ink-300 w-36">{meta.label}</span>
                  <div className="flex-1 h-7 bg-ink-100 dark:bg-ink-800 rounded-lg overflow-hidden">
                    <div className="h-full rounded-lg transition-all duration-700 flex items-center justify-end pr-2" style={{ width: `${Math.max(pct, c.count > 0 ? 12 : 0)}%`, backgroundColor: meta.color }}>
                      {c.count > 0 && <span className="text-xs font-bold text-white">{c.count}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Predictive Insights */}
      <div className="mt-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-lg font-display font-bold text-ink-900 dark:text-white">AI Predictive Insights</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {predictions.map((pred) => {
            const meta = CATEGORY_META[pred.category];
            const Icon = CAT_ICONS[meta.icon] || Construction;
            const trendColor = pred.trend === 'rising' ? 'text-red-500' : pred.trend === 'declining' ? 'text-green-500' : 'text-ink-400';
            const TrendIcon = pred.trend === 'rising' ? ArrowUpRight : pred.trend === 'declining' ? ArrowDownRight : Activity;
            return (
              <div key={pred.category} className="p-4 rounded-2xl bg-white dark:bg-ink-800/60 border border-ink-100 dark:border-ink-700/50">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${meta.color}20` }}>
                      <Icon className="w-5 h-5" style={{ color: meta.color }} />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-ink-800 dark:text-ink-100">{meta.label}</p>
                      <p className="text-xs text-ink-400">Confidence {(pred.confidence * 100).toFixed(0)}%</p>
                    </div>
                  </div>
                  <div className={`flex items-center gap-1 text-sm font-semibold ${trendColor}`}>
                    <TrendIcon className="w-4 h-4" />
                    {pred.change > 0 ? '+' : ''}{pred.change}%
                  </div>
                </div>
                <div className="flex items-center justify-between mb-3 text-sm">
                  <span className="text-ink-500 dark:text-ink-400">Predicted next week</span>
                  <span className="font-bold text-ink-800 dark:text-ink-100">{pred.predicted} reports</span>
                </div>
                <div className="text-xs text-ink-500 dark:text-ink-400 leading-relaxed p-3 rounded-lg bg-ink-50 dark:bg-ink-900/40">
                  {pred.insight}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Hotspot analysis */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-display font-bold text-ink-900 dark:text-white mb-2 flex items-center gap-2">
            <Flame className="w-5 h-5 text-accent-500" /> Hotspot Map
          </h3>
          <p className="text-sm text-ink-500 dark:text-ink-400 mb-4">Areas with clustered issues needing attention</p>
          <div className="h-72 rounded-xl overflow-hidden">
            <IssueMap issues={issues} showHeatmap zoom={10} />
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-display font-bold text-ink-900 dark:text-white mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-accent-500" /> Top Hotspots
          </h3>
          {loadingHot ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-ink-400" />
            </div>
          ) : hotspots.length === 0 ? (
            <div className="text-center py-8 text-sm text-ink-400 dark:text-ink-500">No hotspot clusters detected yet.</div>
          ) : (
            <div className="space-y-2">
              {hotspots.map((hs, i) => {
                const meta = CATEGORY_META[hs.topCategory];
                return (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-ink-50 dark:bg-ink-800/50">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm text-white flex-shrink-0" style={{ backgroundColor: meta.color }}>{i + 1}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink-700 dark:text-ink-200 truncate">{hs.area}</p>
                      <p className="text-xs text-ink-400">{hs.count} issues · {meta.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
