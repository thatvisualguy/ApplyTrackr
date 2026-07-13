'use client';

import { ExternalLink, Edit2, Trash2, ArrowLeft, ArrowRight } from 'lucide-react';
import CompanyAvatar from '@/components/ui/company-avatar';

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

interface ApplicationsTableProps {
  applications: Application[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onEdit: (app: Application) => void;
  onDelete: (app: Application) => void;
  isLoading: boolean;
}

const STATUS_PILLS = {
  applied: { label: 'Applied', style: 'bg-zinc-50 text-zinc-600 border-zinc-200' },
  interview: { label: 'Interview', style: 'bg-blue-50 text-blue-700 border-blue-200/50' },
  offer: { label: 'Offer', style: 'bg-emerald-50 text-emerald-700 border-emerald-200/50' },
  rejected: { label: 'Rejected', style: 'bg-rose-50 text-rose-700 border-rose-200/50' },
  accepted: { label: 'Accepted', style: 'bg-teal-50 text-teal-700 border-teal-200/50' },
};



// Formats YYYY-MM-DD into a localized medium date
function formatDate(dateStr: string): string {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export default function ApplicationsTable({
  applications,
  pagination,
  onPageChange,
  onLimitChange,
  onEdit,
  onDelete,
  isLoading,
}: ApplicationsTableProps) {
  const { total, page, limit, pages } = pagination;
  const startNum = total === 0 ? 0 : (page - 1) * limit + 1;
  const endNum = Math.min(page * limit, total);

  if (isLoading) {
    return (
      <div className="w-full bg-white border border-zinc-100 rounded-2xl overflow-hidden shadow-[0_4px_30px_rgba(0,0,0,0.02)]">
        <div className="divide-y divide-zinc-100">
          {/* Header skeleton */}
          <div className="h-11 bg-zinc-50/50 flex items-center px-6 gap-4">
            <div className="h-4 bg-zinc-200 rounded w-24"></div>
            <div className="h-4 bg-zinc-200 rounded w-20 ml-auto"></div>
          </div>
          {/* Rows skeleton */}
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-14 flex items-center px-6 gap-4 animate-pulse">
              <div className="w-8 h-8 rounded-lg bg-zinc-100"></div>
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 bg-zinc-100 rounded w-[40%]"></div>
                <div className="h-3 bg-zinc-100 rounded w-[25%]"></div>
              </div>
              <div className="h-6 bg-zinc-100 rounded-full w-16"></div>
              <div className="h-4 bg-zinc-100 rounded w-24"></div>
              <div className="h-5 bg-zinc-100 rounded w-5"></div>
              <div className="h-7 bg-zinc-100 rounded w-16"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white border border-zinc-150 rounded-2xl overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.015)] flex flex-col">
      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse select-text">
          <thead>
            <tr className="bg-zinc-50 border-b border-zinc-150 h-11 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              <th className="px-6 min-w-[200px]">Company & Role</th>
              <th className="px-6 min-w-[120px]">Status</th>
              <th className="px-6 min-w-[140px]">Applied Date</th>
              <th className="px-6 min-w-[100px] text-center">Posting</th>
              <th className="px-6 min-w-[100px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {applications.map((app) => {
              const pill = STATUS_PILLS[app.status] || { label: app.status, style: '' };
              return (
                <tr key={app.id} className="hover:bg-zinc-50/50 h-14 transition-colors group">
                  {/* Company & Role */}
                  <td className="px-6">
                    <div className="flex items-center gap-3">
                      <CompanyAvatar name={app.companyName} logoUrl={app.logoUrl} size="sm" />
                      <div className="overflow-hidden">
                        <h4 className="text-sm font-semibold text-zinc-900 truncate leading-snug">{app.companyName}</h4>
                        <p className="text-xs text-zinc-400 truncate mt-0.5 leading-snug">{app.role}</p>
                      </div>
                    </div>
                  </td>

                  {/* Status Pill */}
                  <td className="px-6">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${pill.style}`}>
                      {pill.label}
                    </span>
                  </td>

                  {/* Applied Date */}
                  <td className="px-6 text-sm text-zinc-600 font-medium">
                    {formatDate(app.appliedDate)}
                  </td>

                  {/* Job Posting Link */}
                  <td className="px-6 text-center">
                    {app.jobUrl ? (
                      <a
                        href={app.jobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center p-1.5 text-zinc-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                        title="View Job Posting"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <span className="text-zinc-300 text-xs">—</span>
                    )}
                  </td>

                  {/* Edit/Delete Actions */}
                  <td className="px-6 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => onEdit(app)}
                        className="p-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                        title="Edit Record"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDelete(app)}
                        className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-6 py-3 border-t border-zinc-150 bg-zinc-50/50 flex flex-col sm:flex-row items-center justify-between gap-4 select-none text-xs font-medium text-zinc-500">
        <div className="flex items-center gap-4">
          <span>
            Showing <strong className="text-zinc-800 font-semibold">{startNum}</strong> to{' '}
            <strong className="text-zinc-800 font-semibold">{endNum}</strong> of{' '}
            <strong className="text-zinc-800 font-semibold">{total}</strong> results
          </span>
          
          {/* Limit selector */}
          <div className="flex items-center gap-1.5 border-l border-zinc-200 pl-4">
            <span>Per page:</span>
            <select
              value={limit}
              onChange={(e) => onLimitChange(parseInt(e.target.value))}
              className="bg-transparent text-zinc-800 font-semibold focus:outline-none cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {/* Previous / Next buttons */}
        {pages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="h-8 px-2.5 border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 rounded-lg transition-colors flex items-center justify-center gap-1 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <div className="px-2 text-zinc-700 font-semibold">
              Page {page} of {pages}
            </div>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page === pages}
              className="h-8 px-2.5 border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 rounded-lg transition-colors flex items-center justify-center gap-1 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
