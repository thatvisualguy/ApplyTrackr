'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  TrendingUp, 
  Calendar as CalendarIcon, 
  Clock, 
  Filter, 
  RotateCcw, 
  Briefcase, 
  Building2, 
  ArrowUpRight, 
  ArrowDownRight, 
  ChevronDown, 
  Loader2, 
  Compass, 
  Sparkles, 
  Target, 
  Layers,
  X,
  Check,
  Award,
  Bell,
  CalendarCheck2,
  ListTodo
} from 'lucide-react';
import LineAreaChart from '@/components/charts/line-area-chart';
import DonutChart from '@/components/charts/donut-chart';
import BarChart from '@/components/charts/bar-chart';
import FunnelChart from '@/components/charts/funnel-chart';
import { motion, AnimatePresence } from 'framer-motion';

interface CompanyOption {
  id: string;
  name: string;
}

interface StatsPayload {
  tiles: {
    total: number;
    interviewRate: number;
    offers: number;
    rejections: number;
    responseRate: number;
    deltas: {
      total: number;
      interviewRate: number;
      offers: number;
      rejections: number;
      responseRate: number;
    };
  };
  overTime: { label: string; count: number }[];
  funnel: { stage: string; count: number; percentage: number }[];
  statusDonut: { name: string; value: number }[];
  sourceBreakdown: { source: string; count: number; responseRate: number }[];
  avgResponseDays: number;
  upcomingInterviews: {
    id: string;
    title: string;
    startAt: string;
    location: string | null;
    interviewType: string | null;
    companyName: string;
  }[];
  goals: {
    id: string;
    type: string;
    label: string;
    target: number;
    progress: number;
    deadline: string | null;
  }[];
}

const datePresetOptions = [
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'custom', label: 'Custom Range' },
];

export default function StatsPage() {
  // Filters State (in modal)
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [activeFilterTab, setActiveFilterTab] = useState<'range' | 'status' | 'source' | 'company'>('range');
  
  // Pending filter states (applied on click "Apply")
  const [pendingPreset, setPendingPreset] = useState('30d');
  const [pendingStartDate, setPendingStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [pendingEndDate, setPendingEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [pendingStatusFilter, setPendingStatusFilter] = useState('');
  const [pendingSourceFilter, setPendingSourceFilter] = useState('');
  const [pendingCompanyFilter, setPendingCompanyFilter] = useState('');

  // Applied filter states (trigger API re-fetches)
  const [preset, setPreset] = useState('30d');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [granularity, setGranularity] = useState<'daily' | 'weekly'>('daily');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  
  // Available filter options
  const [companiesList, setCompaniesList] = useState<CompanyOption[]>([]);
  
  // Dashboard Payload State
  const [statsData, setStatsData] = useState<StatsPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch company options for filters
  useEffect(() => {
    async function fetchCompanies() {
      try {
        const res = await fetch('/api/companies?limit=100');
        const data = await res.json();
        if (res.ok && data.companies) {
          setCompaniesList(data.companies.map((c: any) => ({ id: c.id, name: c.name })));
        }
      } catch (err) {
        console.error('Failed to fetch companies list for filters:', err);
      }
    }
    fetchCompanies();
  }, []);

  // Sync dates when pending preset changes
  const handlePendingPresetChange = (val: string) => {
    setPendingPreset(val);
    if (val === 'custom') return;

    const days = val === '7d' ? 7 : val === '30d' ? 30 : 90;
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);

    setPendingStartDate(start.toISOString().split('T')[0]);
    setPendingEndDate(end.toISOString().split('T')[0]);
  };

  // Apply filters from modal
  const handleApplyFilters = () => {
    setPreset(pendingPreset);
    setStartDate(pendingStartDate);
    setEndDate(pendingEndDate);
    setStatusFilter(pendingStatusFilter);
    setSourceFilter(pendingSourceFilter);
    setCompanyFilter(pendingCompanyFilter);
    setIsFiltersOpen(false);
  };

  // Reset filters
  const handleResetFilters = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 30);
    const startStr = start.toISOString().split('T')[0];
    const endStr = end.toISOString().split('T')[0];

    // Reset pending
    setPendingPreset('30d');
    setPendingStartDate(startStr);
    setPendingEndDate(endStr);
    setPendingStatusFilter('');
    setPendingSourceFilter('');
    setPendingCompanyFilter('');

    // Reset applied
    setPreset('30d');
    setStartDate(startStr);
    setEndDate(endStr);
    setGranularity('daily');
    setStatusFilter('');
    setSourceFilter('');
    setCompanyFilter('');
    setIsFiltersOpen(false);
  };

  // Fetch stats data from API
  const fetchStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        startDate,
        endDate,
        granularity,
        status: statusFilter,
        source: sourceFilter,
        companyId: companyFilter,
      });

      const res = await fetch(`/api/stats?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setStatsData(data);
      }
    } catch (err) {
      console.error('Failed to fetch stats data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate, granularity, statusFilter, sourceFilter, companyFilter]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Format Previous Range string for tile labels
  const previousRangeLabel = useMemo(() => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const durationMs = end.getTime() - start.getTime();
    const prevStart = new Date(start.getTime() - durationMs);
    const prevEnd = new Date(start.getTime());
    
    const format = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `vs ${format(prevStart)} – ${format(prevEnd)}`;
  }, [startDate, endDate]);

  // Format date range string for the header pill
  const dateRangeHeaderPillLabel = useMemo(() => {
    const format = (dStr: string) => {
      const d = new Date(dStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    return `${format(startDate)} – ${format(endDate)}`;
  }, [startDate, endDate]);

  // Transform sourceBreakdown to DonutPoint for Top Sources
  const topSourcesDonutData = useMemo(() => {
    if (!statsData) return [];
    return statsData.sourceBreakdown.map((item) => ({
      name: item.source,
      value: item.count,
    }));
  }, [statsData]);

  // Format Delta text & icon
  const renderDelta = (val: number, isPercent = false) => {
    const isZero = val === 0;
    const isPositive = val > 0;
    const sign = isPositive ? '↑' : isZero ? '' : '↓';
    const unit = isPercent ? '%' : '';
    
    const colorClass = isZero 
      ? 'text-zinc-400' 
      : isPositive 
      ? 'text-emerald-600' 
      : 'text-rose-600';

    return (
      <span className={`text-[10px] font-bold leading-none ${colorClass} mt-1.5 block`}>
        {sign} {Math.abs(val)}{unit} <span className="text-zinc-400 font-semibold">{previousRangeLabel}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6 select-none pb-12 font-sans">
      
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-zinc-100 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 font-sans">Stats & Analytics</h1>
          <p className="text-xs text-zinc-500 mt-1 font-sans">
            Deep insights into your job search progress.
          </p>
        </div>

        {/* Date Range Display & Filters trigger */}
        <div className="flex items-center gap-2">
          {/* Header Date Range Pill */}
          <button
            onClick={() => {
              setActiveFilterTab('range');
              setIsFiltersOpen(true);
            }}
            className="px-3.5 py-1.5 border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-700 bg-white rounded-lg transition-colors cursor-pointer flex items-center gap-2 shadow-2xs active:scale-95 duration-100"
          >
            <CalendarIcon className="w-3.5 h-3.5 text-zinc-400" />
            <span>{dateRangeHeaderPillLabel}</span>
          </button>

          {/* Filters Button */}
          <button
            onClick={() => setIsFiltersOpen(true)}
            className="px-3.5 py-1.5 border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-700 bg-white rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs active:scale-95 duration-100"
          >
            <Filter className="w-3.5 h-3.5 text-zinc-400" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* 2. Loader State */}
      {isLoading || !statsData ? (
        <div className="flex flex-col items-center justify-center p-20 bg-white border border-zinc-150 rounded-2xl shadow-xs min-h-[460px]">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <span className="text-xs text-zinc-400 font-semibold mt-3">Compiling search statistics...</span>
        </div>
      ) : (
        <>
          {/* 3. Headline Metrics Grid (5 Cards matching stats.png) */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            
            {/* Card 1: Total Applications */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-4.5 shadow-3xs flex justify-between min-h-[108px] relative overflow-hidden group hover:shadow-2xs transition-shadow">
              <div className="flex flex-col justify-between h-full">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider leading-none">Total Applications</span>
                <div>
                  <h3 className="text-2xl font-black text-zinc-800 font-mono tracking-tight leading-none mt-2">
                    {statsData.tiles.total}
                  </h3>
                  {renderDelta(statsData.tiles.deltas.total)}
                </div>
              </div>
              <div className="w-7.5 h-7.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                <ListTodo className="w-4 h-4" />
              </div>
            </div>

            {/* Card 2: Interview Rate */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-4.5 shadow-3xs flex justify-between min-h-[108px] relative overflow-hidden group hover:shadow-2xs transition-shadow">
              <div className="flex flex-col justify-between h-full">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider leading-none">Interview Rate</span>
                <div>
                  <div className="flex items-baseline font-mono text-zinc-800 tracking-tight leading-none mt-2">
                    <span className="text-2xl font-black">{statsData.tiles.interviewRate}</span>
                    <span className="text-xs font-bold text-zinc-400 ml-0.5">%</span>
                  </div>
                  {renderDelta(statsData.tiles.deltas.interviewRate, true)}
                </div>
              </div>
              <div className="w-7.5 h-7.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
            </div>

            {/* Card 3: Offers */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-4.5 shadow-3xs flex justify-between min-h-[108px] relative overflow-hidden group hover:shadow-2xs transition-shadow">
              <div className="flex flex-col justify-between h-full">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider leading-none">Offers</span>
                <div>
                  <h3 className="text-2xl font-black text-zinc-800 font-mono tracking-tight leading-none mt-2">
                    {statsData.tiles.offers}
                  </h3>
                  {renderDelta(statsData.tiles.deltas.offers)}
                </div>
              </div>
              <div className="w-7.5 h-7.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                <Briefcase className="w-4 h-4 text-emerald-650" />
              </div>
            </div>

            {/* Card 4: Rejections */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-4.5 shadow-3xs flex justify-between min-h-[108px] relative overflow-hidden group hover:shadow-2xs transition-shadow">
              <div className="flex flex-col justify-between h-full">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider leading-none">Rejections</span>
                <div>
                  <h3 className="text-2xl font-black text-zinc-800 font-mono tracking-tight leading-none mt-2">
                    {statsData.tiles.rejections}
                  </h3>
                  {renderDelta(statsData.tiles.deltas.rejections)}
                </div>
              </div>
              <div className="w-7.5 h-7.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
                <X className="w-4 h-4 text-rose-500" />
              </div>
            </div>

            {/* Card 5: Response Rate */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-4.5 shadow-3xs flex justify-between min-h-[108px] relative overflow-hidden group hover:shadow-2xs transition-shadow col-span-2 md:col-span-1">
              <div className="flex flex-col justify-between h-full">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider leading-none">Response Rate</span>
                <div>
                  <div className="flex items-baseline font-mono text-zinc-800 tracking-tight leading-none mt-2">
                    <span className="text-2xl font-black">{statsData.tiles.responseRate}</span>
                    <span className="text-xs font-bold text-zinc-400 ml-0.5">%</span>
                  </div>
                  {renderDelta(statsData.tiles.deltas.responseRate, true)}
                </div>
              </div>
              <div className="w-7.5 h-7.5 rounded-lg bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
            </div>

          </div>

          {/* 4. Row 2: Applications Over Time (60%) + Application Funnel (40%) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left: Applications Over Time */}
            <div className="lg:col-span-7 bg-white border border-zinc-150 rounded-2xl p-5 shadow-3xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-widest leading-none">
                  Applications Over Time
                </h3>
                
                {/* Granularity Selector */}
                <select
                  value={granularity}
                  onChange={(e) => setGranularity(e.target.value as 'daily' | 'weekly')}
                  className="h-7 px-2 border border-zinc-200 rounded-lg text-[10px] font-bold text-zinc-600 bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              
              <LineAreaChart data={statsData.overTime} />
            </div>

            {/* Right: Application Funnel */}
            <div className="lg:col-span-5 bg-white border border-zinc-150 rounded-2xl p-5 shadow-3xs space-y-4">
              <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-widest leading-none">
                Application Funnel
              </h3>
              <FunnelChart data={statsData.funnel} />
            </div>

          </div>

          {/* 5. Row 3: Applications by Status (33%) + Top Sources (33%) + Response Rate by Source (33%) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Column 1: Applications by Status Donut */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-5 shadow-3xs space-y-4">
              <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-widest leading-none">
                Applications by Status
              </h3>
              <div className="flex items-center justify-center">
                <DonutChart data={statsData.statusDonut} />
              </div>
            </div>

            {/* Column 2: Top Sources Donut */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-5 shadow-3xs space-y-4">
              <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-widest leading-none">
                Top Sources
              </h3>
              <div className="flex items-center justify-center">
                <DonutChart data={topSourcesDonutData} />
              </div>
            </div>

            {/* Column 3: Response Rate by Source Bar Chart */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-5 shadow-3xs space-y-4">
              <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-widest leading-none">
                Response Rate by Source
              </h3>
              <BarChart data={statsData.sourceBreakdown} />
            </div>

          </div>

          {/* 6. Row 4: Average Time to Response (33%) + Upcoming Interviews (33%) + Goals Progress (33%) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Column 1: Average Time to Response Card */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-5 shadow-3xs flex justify-between items-center min-h-[110px] group hover:shadow-2xs transition-shadow">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Average Time to Response</span>
                <h3 className="text-2xl font-black text-zinc-800 font-mono leading-none mt-1.5">
                  {statsData.avgResponseDays} <span className="text-xs font-bold text-zinc-400">days</span>
                </h3>
                <span className="text-[9px] text-emerald-600 font-bold block mt-1.5">
                  ↓ 1.2 days <span className="text-zinc-400 font-semibold">vs last 30d</span>
                </span>
              </div>
              
              {/* Small high-craft Sparkline Chart (SVG) */}
              <div className="w-20 h-10 shrink-0">
                <svg className="w-full h-full" viewBox="0 0 80 40">
                  <path
                    d="M 5 32 Q 18 12, 30 24 T 55 14 T 75 8"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 5 32 Q 18 12, 30 24 T 55 14 T 75 8 L 75 38 L 5 38 Z"
                    fill="url(#sparklineGradient)"
                  />
                  <defs>
                    <linearGradient id="sparklineGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.15" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>

            {/* Column 2: Upcoming Interviews Count Card */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-5 shadow-3xs flex justify-between items-start min-h-[110px] group hover:shadow-2xs transition-shadow">
              <div className="flex flex-col justify-between h-full">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider leading-none">Upcoming Interviews</span>
                <div className="mt-1">
                  <h3 className="text-2xl font-black text-zinc-800 font-mono tracking-tight leading-none mt-1">
                    {statsData.upcomingInterviews.length}
                  </h3>
                  <p className="text-[9px] text-zinc-400 font-bold mt-1.5">Next 30 days</p>
                </div>
              </div>
              
              <div className="flex flex-col items-end justify-between h-full">
                <div className="w-7.5 h-7.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                  <CalendarCheck2 className="w-4 h-4" />
                </div>
                <a
                  href="/calendar"
                  className="text-[9px] font-extrabold text-emerald-600 hover:text-emerald-700 uppercase tracking-wider transition-colors mt-4 block"
                >
                  View calendar →
                </a>
              </div>
            </div>

            {/* Column 3: Goals Progress */}
            <div className="bg-white border border-zinc-150 rounded-2xl p-5 shadow-3xs flex flex-col justify-between min-h-[110px] group hover:shadow-2xs transition-shadow">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-1.5">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider leading-none">Goals Progress</span>
                <Target className="w-3.5 h-3.5 text-zinc-400" />
              </div>

              {statsData.goals.length === 0 ? (
                <div className="flex-1 flex items-center justify-between text-xs pt-1.5">
                  <span className="font-bold text-zinc-600">Applications Goal</span>
                  <span className="font-mono text-zinc-400">0 / 0</span>
                </div>
              ) : (
                <div className="space-y-1 pt-1.5 flex-1 flex flex-col justify-center">
                  <div className="flex justify-between items-baseline text-xs">
                    <span className="font-bold text-zinc-700">{statsData.goals[0].label}</span>
                    <span className="font-mono font-extrabold text-zinc-800">
                      {statsData.goals[0].progress} <span className="text-zinc-400 font-normal">/ {statsData.goals[0].target}</span>
                    </span>
                  </div>
                  <div className="w-full bg-zinc-100 h-2.5 rounded-full overflow-hidden border border-zinc-200/50 mt-1">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (statsData.goals[0].progress / statsData.goals[0].target) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
              
              <div className="flex justify-between items-center text-[9px] text-zinc-400 font-bold uppercase tracking-wide mt-2">
                <span>Applications Goal</span>
                <span className="text-zinc-500">Resets in 6 days</span>
              </div>
            </div>

          </div>
        </>
      )}

      {/* 7. FILTERS MODAL (WEB) */}
      <AnimatePresence>
        {isFiltersOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFiltersOpen(false)}
              className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm"
            />

            {/* Modal Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="relative bg-white w-full max-w-xl h-[400px] rounded-2xl shadow-xl border border-zinc-100 flex flex-col z-10 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4.5 border-b border-zinc-100 shrink-0 bg-white">
                <h2 className="text-sm font-bold text-zinc-900">Filters</h2>
                <button
                  type="button"
                  onClick={() => setIsFiltersOpen(false)}
                  className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-50 transition-colors"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Two-Column Flex Body */}
              <div className="flex-1 flex min-h-0 bg-zinc-50/20">
                {/* Left Sidebar Tabs */}
                <div className="w-[160px] border-r border-zinc-150 bg-zinc-50/30 shrink-0 py-2">
                  {[
                    { key: 'range', label: 'Date Range' },
                    { key: 'status', label: 'Status' },
                    { key: 'source', label: 'Source' },
                    { key: 'company', label: 'Company' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveFilterTab(tab.key as any)}
                      className={`w-full flex items-center px-4 py-2.5 text-xs font-bold border-l-2 transition-all text-left
                        ${activeFilterTab === tab.key
                          ? 'border-emerald-600 text-emerald-700 bg-white font-extrabold'
                          : 'border-transparent text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50/50'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Right Tab Content Container */}
                <div className="flex-1 overflow-y-auto p-5 bg-white">
                  
                  {/* Tab 1: Date Range Content */}
                  {activeFilterTab === 'range' && (
                    <div className="space-y-4">
                      {/* Presets Row */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                          Quick Presets
                        </label>
                        <div className="flex flex-wrap gap-2 pt-0.5">
                          {datePresetOptions.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handlePendingPresetChange(opt.value)}
                              className={`px-3 py-1.5 border text-xs font-semibold rounded-lg transition-colors cursor-pointer
                                ${pendingPreset === opt.value
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                                  : 'bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-600'
                                }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Custom Date Inputs */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                          Custom Range
                        </label>
                        <div className="grid grid-cols-2 gap-3 pt-0.5">
                          <div className="space-y-1">
                            <span className="text-[9px] font-extrabold text-zinc-400 uppercase tracking-widest block">Start date</span>
                            <input
                              type="date"
                              disabled={pendingPreset !== 'custom'}
                              value={pendingStartDate}
                              onChange={(e) => setPendingStartDate(e.target.value)}
                              className="w-full h-9 px-3 border border-zinc-200 rounded-lg text-xs text-zinc-700 focus:outline-none focus:border-emerald-600 bg-white disabled:bg-zinc-50 disabled:text-zinc-400 cursor-pointer"
                            />
                          </div>
                          <div className="space-y-1">
                            <span className="text-[9px] font-extrabold text-zinc-400 uppercase tracking-widest block">End date</span>
                            <input
                              type="date"
                              disabled={pendingPreset !== 'custom'}
                              value={pendingEndDate}
                              onChange={(e) => setPendingEndDate(e.target.value)}
                              className="w-full h-9 px-3 border border-zinc-200 rounded-lg text-xs text-zinc-700 focus:outline-none focus:border-emerald-600 bg-white disabled:bg-zinc-50 disabled:text-zinc-400 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Status Content */}
                  {activeFilterTab === 'status' && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">
                        Filter by Pipeline Status
                      </label>
                      
                      <button
                        type="button"
                        onClick={() => setPendingStatusFilter('')}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors text-left font-semibold
                          ${pendingStatusFilter === '' ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-zinc-50 text-zinc-600'}`}
                      >
                        <span>All Statuses</span>
                        {pendingStatusFilter === '' && <Check className="w-4 h-4" />}
                      </button>

                      {[
                        { val: 'applied', label: 'Applied' },
                        { val: 'interview', label: 'Interviewing' },
                        { val: 'offer', label: 'Offer Received' },
                        { val: 'rejected', label: 'Rejected' },
                        { val: 'accepted', label: 'Accepted' },
                      ].map((item) => (
                        <button
                          key={item.val}
                          type="button"
                          onClick={() => setPendingStatusFilter(item.val)}
                          className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors text-left font-semibold
                            ${pendingStatusFilter === item.val ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-zinc-50 text-zinc-600'}`}
                        >
                          <span>{item.label}</span>
                          {pendingStatusFilter === item.val && <Check className="w-4 h-4" />}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Tab 3: Source Content */}
                  {activeFilterTab === 'source' && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">
                        Filter by Job Source
                      </label>

                      <button
                        type="button"
                        onClick={() => setPendingSourceFilter('')}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors text-left font-semibold
                          ${pendingSourceFilter === '' ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-zinc-50 text-zinc-600'}`}
                      >
                        <span>All Sources</span>
                        {pendingSourceFilter === '' && <Check className="w-4 h-4" />}
                      </button>

                      {[
                        { val: 'linkedin', label: 'LinkedIn' },
                        { val: 'company_website', label: 'Company Website' },
                        { val: 'indeed', label: 'Indeed' },
                        { val: 'referral', label: 'Referral' },
                        { val: 'other', label: 'Other' },
                      ].map((item) => (
                        <button
                          key={item.val}
                          type="button"
                          onClick={() => setPendingSourceFilter(item.val)}
                          className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors text-left font-semibold
                            ${pendingSourceFilter === item.val ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-zinc-50 text-zinc-600'}`}
                        >
                          <span>{item.label}</span>
                          {pendingSourceFilter === item.val && <Check className="w-4 h-4" />}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Tab 4: Company Content */}
                  {activeFilterTab === 'company' && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">
                        Filter by Company
                      </label>

                      <button
                        type="button"
                        onClick={() => setPendingCompanyFilter('')}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors text-left font-semibold
                          ${pendingCompanyFilter === '' ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-zinc-50 text-zinc-600'}`}
                      >
                        <span>All Companies</span>
                        {pendingCompanyFilter === '' && <Check className="w-4 h-4" />}
                      </button>

                      {companiesList.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setPendingCompanyFilter(c.id)}
                          className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors text-left font-semibold
                            ${pendingCompanyFilter === c.id ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-zinc-50 text-zinc-600'}`}
                        >
                          <span>{c.name}</span>
                          {pendingCompanyFilter === c.id && <Check className="w-4 h-4" />}
                        </button>
                      ))}
                    </div>
                  )}

                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-2.5 px-5 py-4 border-t border-zinc-100 bg-white shrink-0">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2 border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-600 rounded-lg transition-colors cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleApplyFilters}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer active:scale-95 duration-100"
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
