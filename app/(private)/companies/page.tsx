'use client';

import { useState, useEffect, useCallback } from 'react';
import { Building2, Plus, RefreshCw, ShieldAlert } from 'lucide-react';
import CompaniesGrid from '@/components/companies/companies-grid';
import CompanyModal from '@/components/companies/company-modal';
import DeleteCompanyModal from '@/components/companies/delete-company-modal';

interface Company {
  id: string;
  name: string;
  website?: string | null;
  logoUrl?: string | null;
  location?: string | null;
  notes?: string | null;
  createdAt: string | Date;
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 9, pages: 0 });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [deletingCompany, setDeletingCompany] = useState<Company | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  const fetchCompanies = useCallback(async (targetPage = pagination.page, targetLimit = pagination.limit) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/companies?page=${targetPage}&limit=${targetLimit}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to load companies.');
      }

      setCompanies(result.companies);
      setPagination(result.pagination);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred while fetching your data.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [pagination.page, pagination.limit]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCompanies(1, 9);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePageChange = (newPage: number) => {
    fetchCompanies(newPage, pagination.limit);
  };

  const handleLimitChange = (newLimit: number) => {
    fetchCompanies(1, newLimit);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCompany) return;
    setIsDeleteLoading(true);
    try {
      const response = await fetch(`/api/companies/${deletingCompany.id}`, {
        method: 'DELETE',
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to delete company.');
      }

      setDeletingCompany(null);
      fetchCompanies(pagination.page, pagination.limit);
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 font-sans">Companies</h1>
          <p className="text-xs text-zinc-500 mt-1.5">
            Keep track of the companies you&apos;re applying to, their contacts, and notes.
          </p>
        </div>
        <button
          onClick={() => setIsAddOpen(true)}
          className="h-10 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-emerald-600/10 shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4.5 h-4.5" />
          Add Company
        </button>
      </div>

      {/* Main Content */}
      {error ? (
        <div className="bg-white border border-rose-100 rounded-2xl p-8 text-center space-y-4 max-w-md mx-auto">
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-zinc-900">Failed to Load Companies</h3>
          <p className="text-xs text-zinc-500 max-w-[280px] mx-auto leading-relaxed">{error}</p>
          <button
            onClick={() => fetchCompanies(1, 9)}
            className="h-9 px-4 border border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try Again
          </button>
        </div>
      ) : companies.length === 0 && !isLoading ? (
        <div className="bg-white border border-zinc-150 rounded-2xl p-10 text-center max-w-md mx-auto shadow-[0_4px_30px_rgba(0,0,0,0.015)]">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
            <Building2 className="w-8 h-8 stroke-[1.5]" />
          </div>
          <h2 className="text-base font-bold text-zinc-900 font-sans">No companies yet</h2>
          <p className="text-xs text-zinc-400 mt-2 max-w-[280px] mx-auto leading-relaxed">
            Add companies you&apos;re targeting to keep notes, contacts, and details in one place.
          </p>
          <button
            onClick={() => setIsAddOpen(true)}
            className="mt-6 h-9 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 mx-auto shadow-md shadow-emerald-600/10 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add your first company
          </button>
        </div>
      ) : (
        <CompaniesGrid
          companies={companies}
          pagination={pagination}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          onEdit={(company) => setEditingCompany(company)}
          onDelete={(company) => setDeletingCompany(company)}
          isLoading={isLoading}
        />
      )}

      {/* Add Modal */}
      {isAddOpen && (
        <CompanyModal
          isOpen={isAddOpen}
          onClose={() => setIsAddOpen(false)}
          onSuccess={() => fetchCompanies(1, pagination.limit)}
        />
      )}

      {/* Edit Modal */}
      {editingCompany && (
        <CompanyModal
          isOpen={!!editingCompany}
          onClose={() => setEditingCompany(null)}
          onSuccess={() => fetchCompanies(pagination.page, pagination.limit)}
          company={editingCompany}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingCompany && (
        <DeleteCompanyModal
          isOpen={!!deletingCompany}
          onClose={() => setDeletingCompany(null)}
          onConfirm={handleDeleteConfirm}
          isLoading={isDeleteLoading}
          companyName={deletingCompany?.name || ''}
        />
      )}
    </div>
  );
}
