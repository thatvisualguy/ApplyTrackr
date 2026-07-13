'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Calendar,
  TrendingUp,
  Award,
  AlertTriangle,
  ArrowRight,
  Search,
  Bell,
  ChevronDown,
  ExternalLink,
  MoreVertical,
  Sparkles,
  LineChart,
  ListChecks,
} from 'lucide-react';
import { authClient } from '@/lib/auth/client';
import ApplicationModal from '@/components/applications/application-modal';
import type { DashboardStatDelta } from '@/lib/metrics';

interface Application {
  id: string;
  companyName: string;
  role: string;
  status: 'applied' | 'interview' | 'offer' | 'rejected' | 'accepted';
  appliedDate: string;
  jobUrl?: string | null;
  source?: 'linkedin' | 'company_website' | 'indeed' | 'referral' | 'other' | null;
  notes?: string | null;
}

const STATUS_PILLS = {
  applied: { label: 'Applied', style: 'bg-zinc-50 text-zinc-600 border-zinc-200' },
  interview: { label: 'Interview', style: 'bg-blue-50 text-blue-700 border-blue-200/50' },
  offer: { label: 'Offer', style: 'bg-emerald-50 text-emerald-700 border-emerald-200/50' },
  rejected: { label: 'Rejected', style: 'bg-rose-50 text-rose-700 border-rose-200/50' },
  accepted: { label: 'Accepted', style: 'bg-teal-50 text-teal-700 border-teal-200/50' },
};

function formatDate(dateStr: string): string {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

// Generate persistent color style based on string hash
function getCompanyStyle(name: string): { bg: string; text: string } {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % 5;
  const palettes = [
    { bg: 'bg-blue-50', text: 'text-blue-700' },
    { bg: 'bg-emerald-50', text: 'text-emerald-700' },
    { bg: 'bg-violet-50', text: 'text-violet-700' },
    { bg: 'bg-amber-50', text: 'text-amber-700' },
    { bg: 'bg-rose-50', text: 'text-rose-700' },
  ];
  return palettes[index];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}

const emptyDeltas: DashboardStatDelta = { total: 0, interviewRate: 0, offers: 0, rejections: 0, responseRate: 0 };

function formatDelta(value: number, isPercentagePoints = false): { label: string; positive: boolean } {
  const rounded = Math.round(value);
  const sign = rounded >= 0 ? '↑' : '↓';
  const positive = rounded >= 0;
  const suffix = isPercentagePoints ? 'pts' : '';
  return { label: `${sign} ${Math.abs(rounded)}${suffix}`, positive };
}

export default function DashboardPage() {
  const [userName, setUserName] = useState('User');
  const [recentApps, setRecentApps] = useState<Application[]>([]);
  const [allApps, setAllApps] = useState<Application[]>([]);
  const [stats, setStats] = useState({ total: 0, interviews: 0, offers: 0, rejections: 0 });
  const [deltas, setDeltas] = useState<DashboardStatDelta>(emptyDeltas);
  const [isLoading, setIsLoading] = useState(true);

  // Quick Actions modal trigger
  const [isAddOpen, setIsAddOpen] = useState(false);

  useEffect(() => {
    async function initDashboard() {
      setIsLoading(true);
      try {
        // 1. Fetch User details
        const sessionRes = await authClient.getSession();
        if (sessionRes?.data?.user) {
          setUserName(sessionRes.data.user.name || 'User');
        }

        // 2. Fetch Recent Applications (limit 5) + stats
        const recentResponse = await fetch('/api/applications?page=1&limit=5');
        const recentResult = await recentResponse.json();
        if (recentResponse.ok) {
          setRecentApps(recentResult.applications);
          setStats(recentResult.stats);
          if (recentResult.period) {
            setDeltas(recentResult.period.deltas);
          }
        }

        // 3. Fetch all applications for pipeline snapshot mapping
        const allResponse = await fetch('/api/applications?page=1&limit=100');
        const allResult = await allResponse.json();
        if (allResponse.ok) {
          setAllApps(allResult.applications);
        }
      } catch (error) {
        console.error('Failed to initialize dashboard:', error);
      } finally {
        setIsLoading(false);
      }
    }
    initDashboard();
  }, []);

  // Compute all-time rates for the stat tiles
  const totalResponses = stats.interviews + stats.offers + stats.rejections;
  const interviewRate = stats.total > 0 ? (stats.interviews / stats.total) * 100 : 0;
  const responseRate = stats.total > 0 ? (totalResponses / stats.total) * 100 : 0;

  const totalDelta = formatDelta(deltas.total);
  const interviewRateDelta = formatDelta(deltas.interviewRate, true);
  const offersDelta = formatDelta(deltas.offers);
  const rejectionsDelta = formatDelta(deltas.rejections);
  const responseRateDelta = formatDelta(deltas.responseRate, true);

  // Pipeline columns split
  const pipelineCols = {
    applied: allApps.filter(app => app.status === 'applied'),
    interview: allApps.filter(app => app.status === 'interview'),
    offer: allApps.filter(app => app.status === 'offer'),
    rejected: allApps.filter(app => app.status === 'rejected'),
  };

  return (
    <div className="space-y-6 select-none pb-10">
      {/* 1. Header Line from dashboard.png */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-150 pb-5">
        <div>
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest leading-none">
            Welcome back, {userName}! 👋
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 font-sans mt-2">
            Dashboard
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Here&apos;s an overview of your job search progress.
          </p>
        </div>

        {/* Right side header tools */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          {/* Search bar mock */}
          <div className="relative w-64 hidden md:block select-none">
            <input
              type="text"
              readOnly
              placeholder="Search applications, companies..."
              className="h-9 pl-9 pr-8 w-full border border-zinc-200 bg-white hover:bg-zinc-50/50 rounded-lg text-xs placeholder:text-zinc-400 focus:outline-none transition-all cursor-not-allowed"
            />
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400 pointer-events-none" />
            <span className="absolute right-3 top-2.5 text-[9px] bg-zinc-100 border border-zinc-200 text-zinc-400 rounded px-1 font-mono scale-90 font-semibold select-none pointer-events-none">
              ⌘ K
            </span>
          </div>

          {/* Notifications bell */}
          <button
            className="relative p-2 border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300 rounded-lg text-zinc-400 hover:text-zinc-600 transition-colors shrink-0 shadow-sm cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4.5 h-4.5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 border border-white"></span>
          </button>

          {/* Profile Quick view */}
          <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm font-bold border border-emerald-500/20 shrink-0 shadow-sm">
            {userName ? userName[0].toUpperCase() : 'U'}
          </div>
        </div>
      </div>

      {/* 2. Month Filter row aligned right */}
      <div className="flex justify-between items-center">
        <div></div>
        <button className="h-9 px-3.5 border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer">
          <Calendar className="w-3.5 h-3.5 text-zinc-400" />
          <span>This Month</span>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 ml-1" />
        </button>
      </div>

      {/* 3. 5 Stats Cards Row matching mockup highlights and trends */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Applications */}
        <div className="bg-white p-4.5 border border-zinc-150 rounded-2xl relative overflow-hidden flex flex-col justify-between h-28 shadow-[0_2px_8px_rgba(0,0,0,0.01)] hover:border-zinc-200 transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-400"></div>
          <div className="flex justify-between items-start text-zinc-400">
            <span className="text-[9px] font-extrabold uppercase tracking-widest">Total Applications</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100/50 flex items-center justify-center text-emerald-600">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-1.5">
            <p className="text-2xl font-bold text-zinc-900 leading-none">{isLoading ? '...' : stats.total}</p>
            <p className={`text-[9.5px] mt-2 font-bold flex items-center gap-1 ${totalDelta.positive ? 'text-emerald-600' : 'text-rose-600'}`}>
              <span>{isLoading ? '...' : totalDelta.label}</span>
              <span className="text-zinc-400 font-semibold">vs last month</span>
            </p>
          </div>
        </div>

        {/* Interview Rate */}
        <div className="bg-white p-4.5 border border-zinc-150 rounded-2xl relative overflow-hidden flex flex-col justify-between h-28 shadow-[0_2px_8px_rgba(0,0,0,0.01)] hover:border-zinc-200 transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-blue-400"></div>
          <div className="flex justify-between items-start text-zinc-400">
            <span className="text-[9px] font-extrabold uppercase tracking-widest">Interview Rate</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100/50 flex items-center justify-center text-blue-600">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-1.5">
            <p className="text-2xl font-bold text-zinc-900 leading-none">
              {isLoading ? '...' : `${interviewRate.toFixed(0)}%`}
            </p>
            <p className={`text-[9.5px] mt-2 font-bold flex items-center gap-1 ${interviewRateDelta.positive ? 'text-emerald-600' : 'text-rose-600'}`}>
              <span>{isLoading ? '...' : interviewRateDelta.label}</span>
              <span className="text-zinc-400 font-semibold">vs last month</span>
            </p>
          </div>
        </div>

        {/* Offers */}
        <div className="bg-white p-4.5 border border-zinc-150 rounded-2xl relative overflow-hidden flex flex-col justify-between h-28 shadow-[0_2px_8px_rgba(0,0,0,0.01)] hover:border-zinc-200 transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500"></div>
          <div className="flex justify-between items-start text-zinc-400">
            <span className="text-[9px] font-extrabold uppercase tracking-widest">Offers</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100/50 flex items-center justify-center text-emerald-600">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-1.5">
            <p className="text-2xl font-bold text-zinc-900 leading-none">{isLoading ? '...' : stats.offers}</p>
            <p className={`text-[9.5px] mt-2 font-bold flex items-center gap-1 ${offersDelta.positive ? 'text-emerald-600' : 'text-rose-600'}`}>
              <span>{isLoading ? '...' : offersDelta.label}</span>
              <span className="text-zinc-400 font-semibold">vs last month</span>
            </p>
          </div>
        </div>

        {/* Rejections */}
        <div className="bg-white p-4.5 border border-zinc-150 rounded-2xl relative overflow-hidden flex flex-col justify-between h-28 shadow-[0_2px_8px_rgba(0,0,0,0.01)] hover:border-zinc-200 transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-rose-400"></div>
          <div className="flex justify-between items-start text-zinc-400">
            <span className="text-[9px] font-extrabold uppercase tracking-widest">Rejections</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-100/50 flex items-center justify-center text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-1.5">
            <p className="text-2xl font-bold text-zinc-900 leading-none">{isLoading ? '...' : stats.rejections}</p>
            <p className={`text-[9.5px] mt-2 font-bold flex items-center gap-1 ${rejectionsDelta.positive ? 'text-rose-600' : 'text-emerald-600'}`}>
              <span>{isLoading ? '...' : rejectionsDelta.label}</span>
              <span className="text-zinc-400 font-semibold">vs last month</span>
            </p>
          </div>
        </div>

        {/* Response Rate */}
        <div className="bg-white p-4.5 border border-zinc-150 rounded-2xl relative overflow-hidden flex flex-col justify-between h-28 shadow-[0_2px_8px_rgba(0,0,0,0.01)] hover:border-zinc-200 transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-violet-400"></div>
          <div className="flex justify-between items-start text-zinc-400">
            <span className="text-[9px] font-extrabold uppercase tracking-widest">Response Rate</span>
            <div className="w-8 h-8 rounded-lg bg-violet-50 border border-violet-100/50 flex items-center justify-center text-violet-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-1.5">
            <p className="text-2xl font-bold text-zinc-900 leading-none">
              {isLoading ? '...' : `${responseRate.toFixed(0)}%`}
            </p>
            <p className={`text-[9.5px] mt-2 font-bold flex items-center gap-1 ${responseRateDelta.positive ? 'text-emerald-600' : 'text-rose-600'}`}>
              <span>{isLoading ? '...' : responseRateDelta.label}</span>
              <span className="text-zinc-400 font-semibold">vs last month</span>
            </p>
          </div>
        </div>
      </div>

      {/* 4. First Row Grid: Funnel + Line Chart + Action Center (Phase 3 placeholders) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Application Funnel (Left 4 columns) — placeholder, wired in Phase 3 */}
        <div className="lg:col-span-4 bg-white border border-zinc-150 rounded-2xl p-5 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-zinc-900">Application Funnel</h3>
          <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 text-center">
            <div className="w-9 h-9 rounded-lg bg-zinc-50 border border-zinc-150 flex items-center justify-center text-zinc-300">
              <ListChecks className="w-4.5 h-4.5" />
            </div>
            <p className="text-xs font-bold text-zinc-400">Coming in Phase 3</p>
            <p className="text-[10px] text-zinc-400 max-w-[180px]">Stage-by-stage conversion breakdown</p>
          </div>
        </div>

        {/* Applications Over Time (Middle 5 columns) — placeholder, wired in Phase 3 */}
        <div className="lg:col-span-5 bg-white border border-zinc-150 rounded-2xl p-5 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-zinc-900">Applications Over Time</h3>
          <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 text-center">
            <div className="w-9 h-9 rounded-lg bg-zinc-50 border border-zinc-150 flex items-center justify-center text-zinc-300">
              <LineChart className="w-4.5 h-4.5" />
            </div>
            <p className="text-xs font-bold text-zinc-400">Coming in Phase 3</p>
            <p className="text-[10px] text-zinc-400 max-w-[220px]">Trend chart of applications submitted over time</p>
          </div>
        </div>

        {/* Action Center (Right 4 columns) — placeholder, wired in Phase 3 */}
        <div className="lg:col-span-4 bg-white border border-zinc-150 rounded-2xl p-5 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-zinc-900">Action Center</h3>
          <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 text-center">
            <div className="w-9 h-9 rounded-lg bg-zinc-50 border border-zinc-150 flex items-center justify-center text-zinc-300">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <p className="text-xs font-bold text-zinc-400">Coming in Phase 3</p>
            <p className="text-[10px] text-zinc-400 max-w-[180px]">Follow-up reminders and personalized insights</p>
          </div>
        </div>
      </div>

      {/* 5. Second Row Grid: Recent Applications + Pipeline Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Recent Applications table list (Left 7 columns) */}
        <div className="lg:col-span-7 bg-white border border-zinc-150 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-900">Recent Applications</h3>
            <Link 
              href="/applications" 
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-3 animate-pulse">
                  <div className="w-7 h-7 rounded-lg bg-zinc-100 shrink-0"></div>
                  <div className="flex-1 space-y-1">
                    <div className="h-3 bg-zinc-100 rounded w-[40%]"></div>
                    <div className="h-2.5 bg-zinc-100 rounded w-[20%]"></div>
                  </div>
                  <div className="w-14 h-5 bg-zinc-100 rounded-full"></div>
                </div>
              ))}
            </div>
          ) : recentApps.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-xs text-zinc-400">No applications recorded yet.</p>
              <button
                onClick={() => setIsAddOpen(true)}
                className="mt-4 text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline"
              >
                Create your first application
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto select-text">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-zinc-50/50 border-b border-zinc-100 h-9 font-bold text-zinc-400 uppercase tracking-wider">
                    <th className="px-6 min-w-[140px]">Company</th>
                    <th className="px-6 min-w-[140px]">Role</th>
                    <th className="px-6 min-w-[80px]">Status</th>
                    <th className="px-6 min-w-[100px]">Applied</th>
                    <th className="px-6 min-w-[60px] text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {recentApps.map((app) => {
                    const pill = STATUS_PILLS[app.status as keyof typeof STATUS_PILLS] || { label: app.status, style: '' };
                    const initialStyle = getCompanyStyle(app.companyName);
                    return (
                      <tr key={app.id} className="hover:bg-zinc-50/50 h-12 transition-colors">
                        <td className="px-6">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-7 h-7 rounded-lg ${initialStyle.bg} ${initialStyle.text} flex items-center justify-center text-[10px] font-bold shrink-0 border border-zinc-200/40`}>
                              {getInitials(app.companyName)}
                            </div>
                            <span className="font-bold text-zinc-800 truncate max-w-[100px]">
                              {app.companyName}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 text-zinc-500 font-semibold truncate max-w-[120px]">
                          {app.role}
                        </td>
                        <td className="px-6">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold border shrink-0 ${pill.style}`}>
                            {pill.label}
                          </span>
                        </td>
                        <td className="px-6 text-zinc-400 font-semibold select-all">
                          {formatDate(app.appliedDate)}
                        </td>
                        <td className="px-6 text-right">
                          <div className="inline-flex items-center gap-1.5 text-zinc-400">
                            {app.jobUrl && (
                              <a href={app.jobUrl} target="_blank" rel="noopener noreferrer" className="p-1 hover:bg-zinc-100 hover:text-zinc-600 rounded">
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button className="p-1 hover:bg-zinc-100 hover:text-zinc-600 rounded">
                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Side: Pipeline Snapshot Columns (Right 5 columns) */}
        <div className="lg:col-span-5 bg-white border border-zinc-150 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
            <h3 className="text-sm font-bold text-zinc-900">Pipeline Snapshot</h3>
            <Link 
              href="/applications" 
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-0.5 transition-colors"
            >
              View full pipeline
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-4 gap-2.5 py-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-2 animate-pulse">
                  <div className="h-6 bg-zinc-100 rounded w-16"></div>
                  <div className="h-14 bg-zinc-50 rounded"></div>
                </div>
              ))}
            </div>
          ) : (
            /* Kanban Flex Grid Layout matching mockup */
            <div className="grid grid-cols-4 gap-2 select-none">
              {/* Column 1: Applied */}
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Applied</span>
                  <span className="text-[10px] font-bold text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded-md">
                    {pipelineCols.applied.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {pipelineCols.applied.slice(0, 2).map((app) => (
                    <div key={app.id} className="p-2 border border-zinc-150 bg-zinc-50/40 rounded-xl space-y-1">
                      <p className="text-[10px] font-bold text-zinc-800 truncate">{app.companyName}</p>
                      <p className="text-[9px] text-zinc-400 font-semibold truncate">{app.role}</p>
                      <p className="text-[8px] text-zinc-400 font-semibold text-right leading-none mt-1">
                        {formatDate(app.appliedDate).split(',')[0]}
                      </p>
                    </div>
                  ))}
                  {pipelineCols.applied.length > 2 && (
                    <Link href="/applications" className="block text-center text-[9px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline pt-1">
                      + {pipelineCols.applied.length - 2} more
                    </Link>
                  )}
                </div>
              </div>

              {/* Column 2: Interview */}
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Interview</span>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-md">
                    {pipelineCols.interview.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {pipelineCols.interview.slice(0, 2).map((app) => (
                    <div key={app.id} className="p-2 border border-blue-100 bg-blue-50/20 rounded-xl space-y-1">
                      <p className="text-[10px] font-bold text-zinc-800 truncate">{app.companyName}</p>
                      <p className="text-[9px] text-zinc-400 font-semibold truncate">{app.role}</p>
                      <p className="text-[8px] text-zinc-400 font-semibold text-right leading-none mt-1">
                        {formatDate(app.appliedDate).split(',')[0]}
                      </p>
                    </div>
                  ))}
                  {pipelineCols.interview.length > 2 && (
                    <Link href="/applications" className="block text-center text-[9px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline pt-1">
                      + {pipelineCols.interview.length - 2} more
                    </Link>
                  )}
                </div>
              </div>

              {/* Column 3: Offer */}
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Offer</span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                    {pipelineCols.offer.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {pipelineCols.offer.slice(0, 2).map((app) => (
                    <div key={app.id} className="p-2 border border-emerald-100 bg-emerald-50/20 rounded-xl space-y-1">
                      <p className="text-[10px] font-bold text-zinc-800 truncate">{app.companyName}</p>
                      <p className="text-[9px] text-zinc-400 font-semibold truncate">{app.role}</p>
                      <p className="text-[8px] text-zinc-400 font-semibold text-right leading-none mt-1">
                        {formatDate(app.appliedDate).split(',')[0]}
                      </p>
                    </div>
                  ))}
                  {pipelineCols.offer.length > 2 && (
                    <Link href="/applications" className="block text-center text-[9px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline pt-1">
                      + {pipelineCols.offer.length - 2} more
                    </Link>
                  )}
                </div>
              </div>

              {/* Column 4: Rejected */}
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Rejected</span>
                  <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded-md">
                    {pipelineCols.rejected.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {pipelineCols.rejected.slice(0, 2).map((app) => (
                    <div key={app.id} className="p-2 border border-rose-100 bg-rose-50/20 rounded-xl space-y-1">
                      <p className="text-[10px] font-bold text-zinc-800 truncate">{app.companyName}</p>
                      <p className="text-[9px] text-zinc-400 font-semibold truncate">{app.role}</p>
                      <p className="text-[8px] text-zinc-400 font-semibold text-right leading-none mt-1">
                        {formatDate(app.appliedDate).split(',')[0]}
                      </p>
                    </div>
                  ))}
                  {pipelineCols.rejected.length > 2 && (
                    <Link href="/applications" className="block text-center text-[9px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline pt-1">
                      + {pipelineCols.rejected.length - 2} more
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Add Modal */}
      {isAddOpen && (
        <ApplicationModal 
          isOpen={isAddOpen} 
          onClose={() => setIsAddOpen(false)} 
          onSuccess={() => {
            window.location.reload();
          }}
        />
      )}
    </div>
  );
}
