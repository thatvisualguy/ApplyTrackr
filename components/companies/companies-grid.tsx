'use client';

import { Globe, MapPin, Edit2, Trash2, ArrowLeft, ArrowRight } from 'lucide-react';
import CompanyAvatar from '@/components/ui/company-avatar';

interface Company {
  id: string;
  name: string;
  website?: string | null;
  logoUrl?: string | null;
  location?: string | null;
  notes?: string | null;
  createdAt: string | Date;
}

interface CompaniesGridProps {
  companies: Company[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onEdit: (company: Company) => void;
  onDelete: (company: Company) => void;
  isLoading: boolean;
}

function hostnameFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default function CompaniesGrid({
  companies,
  pagination,
  onPageChange,
  onLimitChange,
  onEdit,
  onDelete,
  isLoading,
}: CompaniesGridProps) {
  const { total, page, limit, pages } = pagination;
  const startNum = total === 0 ? 0 : (page - 1) * limit + 1;
  const endNum = Math.min(page * limit, total);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="bg-white border border-zinc-150 rounded-2xl p-5 animate-pulse space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-zinc-100"></div>
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 bg-zinc-100 rounded w-[60%]"></div>
                <div className="h-3 bg-zinc-100 rounded w-[40%]"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {companies.map((company) => (
          <div
            key={company.id}
            className="bg-white border border-zinc-150 rounded-2xl p-5 shadow-sm hover:border-zinc-200 transition-colors group flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 overflow-hidden">
                <CompanyAvatar name={company.name} logoUrl={company.logoUrl} size="md" />
                <div className="overflow-hidden">
                  <h3 className="text-sm font-bold text-zinc-900 truncate leading-snug">{company.name}</h3>
                  {company.location && (
                    <p className="text-xs text-zinc-400 truncate mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {company.location}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button
                  onClick={() => onEdit(company)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                  title="Edit Company"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDelete(company)}
                  className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  title="Delete Company"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {company.website && (
              <a
                href={company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-emerald-600 transition-colors w-fit"
              >
                <Globe className="w-3.5 h-3.5" />
                {hostnameFromUrl(company.website)}
              </a>
            )}

            {company.notes && (
              <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">{company.notes}</p>
            )}
          </div>
        ))}
      </div>

      {/* Pagination Footer */}
      <div className="px-6 py-3 border-t border-zinc-150 bg-white rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 select-none text-xs font-medium text-zinc-500">
        <div className="flex items-center gap-4">
          <span>
            Showing <strong className="text-zinc-800 font-semibold">{startNum}</strong> to{' '}
            <strong className="text-zinc-800 font-semibold">{endNum}</strong> of{' '}
            <strong className="text-zinc-800 font-semibold">{total}</strong> results
          </span>

          <div className="flex items-center gap-1.5 border-l border-zinc-200 pl-4">
            <span>Per page:</span>
            <select
              value={limit}
              onChange={(e) => onLimitChange(parseInt(e.target.value))}
              className="bg-transparent text-zinc-800 font-semibold focus:outline-none cursor-pointer"
            >
              <option value={9}>9</option>
              <option value={18}>18</option>
              <option value={36}>36</option>
            </select>
          </div>
        </div>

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
