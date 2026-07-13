'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Briefcase,
  Calendar,
  AlertTriangle,
  Award,
  Plus,
  RefreshCw,
  ShieldAlert,
  List,
  LayoutGrid
} from 'lucide-react';
import ApplicationsTable from '@/components/applications/applications-table';
import ApplicationModal from '@/components/applications/application-modal';
import DeleteConfirmModal from '@/components/applications/delete-confirm-modal';
import KanbanBoard from '@/components/applications/kanban-board';

interface Application {
  id: string;
  companyId?: string | null;
  companyName: string;
  role: string;
  status: 'applied' | 'interview' | 'offer' | 'rejected' | 'accepted';
  appliedDate: string;
  jobUrl?: string | null;
  source?: 'linkedin' | 'company_website' | 'indeed' | 'referral' | 'other' | null;
  notes?: string | null;
  boardOrder: number;
  createdAt: string | Date;
  logoUrl?: string | null;
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [stats, setStats] = useState({ total: 0, interviews: 0, offers: 0, rejections: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, pages: 0 });

  const [view, setView] = useState<'table' | 'kanban'>('table');
  const [mounted, setMounted] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState<'applied' | 'interview' | 'offer' | 'rejected' | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal States
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [deletingApp, setDeletingApp] = useState<Application | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  // Fetch applications
  const fetchApps = useCallback(async (
    targetPage = pagination.page,
    targetLimit = pagination.limit,
    targetView = view
  ) => {
    setIsLoading(true);
    setError(null);
    try {
      const isKanban = targetView === 'kanban';
      const pageParam = isKanban ? 1 : targetPage;
      const limitParam = isKanban ? 1000 : targetLimit;

      const response = await fetch(`/api/applications?page=${pageParam}&limit=${limitParam}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to load applications.');
      }

      setApplications(result.applications);
      setStats(result.stats);
      setPagination(result.pagination);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred while fetching your data.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [pagination.page, pagination.limit, view]);

  // Read view preference from URL on mount
  useEffect(() => {
    setMounted(true);
    let initialView: 'table' | 'kanban' = 'table';
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('view');
      if (v === 'kanban' || v === 'table') {
        initialView = v;
      }
    }

    if (initialView !== 'table') {
      setView(initialView);
    }

    // Fetch apps for the correct view on mount asynchronously to avoid cascading renders
    const timer = setTimeout(() => {
      fetchApps(1, initialView === 'kanban' ? 1000 : 10, initialView);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchApps]);

  const handleViewChange = (newView: 'table' | 'kanban') => {
    setView(newView);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set('view', newView);
      window.history.pushState({}, '', `${window.location.pathname}?${params.toString()}`);
    }
    // Fetch with new view constraints
    fetchApps(1, newView === 'kanban' ? 1000 : 10, newView);
  };

  const handlePageChange = (newPage: number) => {
    fetchApps(newPage, pagination.limit, view);
  };

  const handleLimitChange = (newLimit: number) => {
    fetchApps(1, newLimit, view);
  };

  const handleOpenAddWithStatus = (colStatus: 'applied' | 'interview' | 'offer' | 'rejected') => {
    setDefaultStatus(colStatus);
    setIsAddOpen(true);
  };

  const handleCloseAdd = () => {
    setIsAddOpen(false);
    setDefaultStatus(undefined);
  };

  // Delete Action handler
  const handleDeleteConfirm = async () => {
    if (!deletingApp) return;
    setIsDeleteLoading(true);
    try {
      const response = await fetch(`/api/applications/${deletingApp.id}`, {
        method: 'DELETE',
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to delete application.');
      }

      setDeletingApp(null);
      fetchApps(view === 'kanban' ? 1 : pagination.page, view === 'kanban' ? 1000 : pagination.limit, view);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred.';
      alert(message);
    } finally {
      setIsDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 select-none">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 font-sans">Applications</h1>
          <p className="text-xs text-zinc-500 mt-1.5">
            Track your job search progress, interview stages, and offer pipelines.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto shrink-0 select-none">
          {/* View Toggle */}
          <div className="inline-flex p-1 bg-zinc-200/40 rounded-xl border border-zinc-200/50">
            <button
              onClick={() => handleViewChange('table')}
              className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${view === 'table'
                ? 'bg-white text-emerald-700 shadow-sm border border-zinc-200/10 font-bold'
                : 'text-zinc-500 hover:text-zinc-900 font-medium'
                }`}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              onClick={() => handleViewChange('kanban')}
              className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${view === 'kanban'
                ? 'bg-white text-emerald-700 shadow-sm border border-zinc-200/10 font-bold'
                : 'text-zinc-500 hover:text-zinc-900 font-medium'
                }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kanban
            </button>
          </div>

          <button
            onClick={() => setIsAddOpen(true)}
            className="h-10 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-emerald-600/10 shrink-0 cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            Add Job
          </button>
        </div>
      </div>

      {/* Summary Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 select-none">
        {/* Metric 1: Total */}
        <div className="bg-white p-5 border border-zinc-150 rounded-2xl shadow-sm flex items-center gap-4 relative overflow-hidden group hover:border-zinc-200 transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-zinc-300"></div>
          <div className="w-10 h-10 rounded-xl bg-zinc-50 border border-zinc-100 flex items-center justify-center text-zinc-600 group-hover:scale-105 transition-transform">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider leading-none">Total Applications</p>
            <p className="text-xl font-bold text-zinc-950 mt-1.5 leading-none">{isLoading && applications.length === 0 ? '...' : stats.total}</p>
          </div>
        </div>

        {/* Metric 2: Interviews */}
        <div className="bg-white p-5 border border-zinc-150 rounded-2xl shadow-sm flex items-center gap-4 relative overflow-hidden group hover:border-zinc-200 transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-blue-500"></div>
          <div className="w-10 h-10 rounded-xl bg-blue-50/50 border border-blue-100/50 flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider leading-none">Interviews</p>
            <p className="text-xl font-bold text-zinc-950 mt-1.5 leading-none">{isLoading && applications.length === 0 ? '...' : stats.interviews}</p>
          </div>
        </div>

        {/* Metric 3: Offers */}
        <div className="bg-white p-5 border border-zinc-150 rounded-2xl shadow-sm flex items-center gap-4 relative overflow-hidden group hover:border-zinc-200 transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500"></div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50/50 border border-emerald-100/50 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider leading-none">Offers Received</p>
            <p className="text-xl font-bold text-zinc-950 mt-1.5 leading-none">{isLoading && applications.length === 0 ? '...' : stats.offers}</p>
          </div>
        </div>

        {/* Metric 4: Rejections */}
        <div className="bg-white p-5 border border-zinc-150 rounded-2xl shadow-sm flex items-center gap-4 relative overflow-hidden group hover:border-zinc-200 transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500"></div>
          <div className="w-10 h-10 rounded-xl bg-rose-50/50 border border-rose-100/50 flex items-center justify-center text-rose-600 group-hover:scale-105 transition-transform">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider leading-none">Rejections</p>
            <p className="text-xl font-bold text-zinc-950 mt-1.5 leading-none">{isLoading && applications.length === 0 ? '...' : stats.rejections}</p>
          </div>
        </div>
      </div>

      {/* Main Table or Kanban Board Content */}
      {error ? (
        /* Error State Card */
        <div className="bg-white border border-rose-100 rounded-2xl p-8 text-center space-y-4 max-w-md mx-auto">
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-zinc-900">Failed to Load Applications</h3>
          <p className="text-xs text-zinc-500 max-w-[280px] mx-auto leading-relaxed">{error}</p>
          <button
            onClick={() => fetchApps(view === 'kanban' ? 1 : 1, view === 'kanban' ? 1000 : 10, view)}
            className="h-9 px-4 border border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try Again
          </button>
        </div>
      ) : applications.length === 0 && !isLoading ? (
        /* Empty State Card */
        <div className="bg-white border border-zinc-150 rounded-2xl p-10 text-center max-w-md mx-auto shadow-[0_4px_30px_rgba(0,0,0,0.015)] select-none">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
            <Briefcase className="w-8 h-8 stroke-[1.5]" />
          </div>
          <h2 className="text-base font-bold text-zinc-900 font-sans">No applications yet</h2>
          <p className="text-xs text-zinc-400 mt-2 max-w-[280px] mx-auto leading-relaxed">
            Keep track of your job hunt by logging your active, past, or interviewing applications here.
          </p>
          <button
            onClick={() => setIsAddOpen(true)}
            className="mt-6 h-9 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 mx-auto shadow-md shadow-emerald-600/10 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add your first application
          </button>
        </div>
      ) : !mounted ? (
        /* Render loading table skeleton while waiting for client mounting to match SSR exactly */
        <div className="w-full bg-white border border-zinc-100 rounded-2xl overflow-hidden shadow-[0_4px_30px_rgba(0,0,0,0.02)] animate-pulse">
          <div className="divide-y divide-zinc-100">
            <div className="h-11 bg-zinc-50/50 flex items-center px-6 gap-4">
              <div className="h-4 bg-zinc-200 rounded w-24"></div>
              <div className="h-4 bg-zinc-200 rounded w-20 ml-auto"></div>
            </div>
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-14 flex items-center px-6 gap-4">
                <div className="w-8 h-8 rounded-lg bg-zinc-100"></div>
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-zinc-100 rounded w-[30%]"></div>
                  <div className="h-3 bg-zinc-100 rounded w-[20%]"></div>
                </div>
                <div className="h-6 w-16 rounded-full bg-zinc-100"></div>
                <div className="h-4 bg-zinc-100 rounded w-16"></div>
                <div className="w-10 h-8 rounded-lg bg-zinc-100 ml-auto"></div>
              </div>
            ))}
          </div>
        </div>
      ) : view === 'kanban' ? (
        /* Kanban View */
        <KanbanBoard
          applications={applications}
          onEdit={(app) => setEditingApp(app)}
          onDelete={(app) => setDeletingApp(app)}
          onAddClick={handleOpenAddWithStatus}
          isLoading={isLoading}
          onRefresh={() => fetchApps(1, 1000, 'kanban')}
        />
      ) : (
        /* Table Content view */
        <ApplicationsTable
          applications={applications}
          pagination={pagination}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          onEdit={(app) => setEditingApp(app)}
          onDelete={(app) => setDeletingApp(app)}
          isLoading={isLoading}
        />
      )}

      {/* Add Modal */}
      {isAddOpen && (
        <ApplicationModal
          isOpen={isAddOpen}
          onClose={handleCloseAdd}
          defaultStatus={defaultStatus}
          onSuccess={() => fetchApps(view === 'kanban' ? 1 : 1, view === 'kanban' ? 1000 : pagination.limit, view)}
        />
      )}

      {/* Edit Modal */}
      {editingApp && (
        <ApplicationModal
          isOpen={!!editingApp}
          onClose={() => setEditingApp(null)}
          onSuccess={() => fetchApps(view === 'kanban' ? 1 : pagination.page, view === 'kanban' ? 1000 : pagination.limit, view)}
          application={editingApp}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingApp && (
        <DeleteConfirmModal
          isOpen={!!deletingApp}
          onClose={() => setDeletingApp(null)}
          onConfirm={handleDeleteConfirm}
          isLoading={isDeleteLoading}
          companyName={deletingApp?.companyName || ''}
          role={deletingApp?.role || ''}
        />
      )}
    </div>
  );
}

