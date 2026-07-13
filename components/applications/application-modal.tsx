'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Link as LinkIcon, FileText, Briefcase, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import CompanyCombobox from '@/components/companies/company-combobox';

interface ApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultStatus?: 'applied' | 'interview' | 'offer' | 'rejected' | 'accepted';
  application?: {
    id: string;
    companyId?: string | null;
    companyName: string;
    role: string;
    status: 'applied' | 'interview' | 'offer' | 'rejected' | 'accepted';
    appliedDate: string;
    jobUrl?: string | null;
    source?: 'linkedin' | 'company_website' | 'indeed' | 'referral' | 'other' | null;
    notes?: string | null;
  };
}

const STATUS_OPTIONS = [
  { value: 'applied', label: 'Applied', color: 'bg-zinc-100 text-zinc-800 border-zinc-200' },
  { value: 'interview', label: 'Interview', color: 'bg-blue-50 text-blue-700 border-blue-150' },
  { value: 'offer', label: 'Offer', color: 'bg-emerald-50 text-emerald-700 border-emerald-150' },
  { value: 'rejected', label: 'Rejected', color: 'bg-rose-50 text-rose-700 border-rose-150' },
  { value: 'accepted', label: 'Accepted', color: 'bg-teal-50 text-teal-700 border-teal-150' },
];

const SOURCE_OPTIONS = [
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'company_website', label: 'Company Website' },
  { value: 'indeed', label: 'Indeed' },
  { value: 'referral', label: 'Referral' },
  { value: 'other', label: 'Other' },
];

export default function ApplicationModal({
  isOpen,
  onClose,
  onSuccess,
  defaultStatus,
  application,
}: ApplicationModalProps) {
  const router = useRouter();
  const isEdit = !!application;

  const [companyName, setCompanyName] = useState(application?.companyName || '');
  const [companyId, setCompanyId] = useState<string | null>(application?.companyId || null);
  const [role, setRole] = useState(application?.role || '');
  const [status, setStatus] = useState<'applied' | 'interview' | 'offer' | 'rejected' | 'accepted'>(application?.status || defaultStatus || 'applied');
  const [appliedDate, setAppliedDate] = useState(application?.appliedDate || (() => new Date().toISOString().split('T')[0]));
  const [jobUrl, setJobUrl] = useState(application?.jobUrl || '');
  const [source, setSource] = useState<string>(application?.source || '');
  const [notes, setNotes] = useState(application?.notes || '');

  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Client-side validations
    if (!companyName.trim()) {
      setFormError('Company name is required.');
      return;
    }
    if (!role.trim()) {
      setFormError('Role/Position is required.');
      return;
    }
    if (!appliedDate) {
      setFormError('Applied date is required.');
      return;
    }

    // Date validation: Cannot be in the future
    const today = new Date().toISOString().split('T')[0];
    if (appliedDate > today) {
      setFormError('Applied date cannot be in the future.');
      return;
    }

    // URL validation
    if (jobUrl.trim()) {
      try {
        new URL(jobUrl.trim());
      } catch {
        // Allow relative or fix protocol if they forgot http
        if (!/^https?:\/\//i.test(jobUrl.trim())) {
          setJobUrl('https://' + jobUrl.trim());
        } else {
          setFormError('Please enter a valid job posting URL (e.g. https://example.com).');
          return;
        }
      }
    }

    setIsLoading(true);

    try {
      const response = await fetch(
        isEdit ? `/api/applications/${application.id}` : '/api/applications',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            companyId,
            companyName: companyName.trim(),
            role: role.trim(),
            status,
            appliedDate,
            jobUrl: jobUrl.trim() || null,
            source: source || null,
            notes: notes.trim() || null,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Something went wrong.');
      }

      setIsLoading(false);
      onClose();
      if (onSuccess) onSuccess();
      router.refresh();
    } catch (err: unknown) {
      setIsLoading(true);
      const message = err instanceof Error ? err.message : 'An error occurred while saving the application.';
      setIsLoading(false);
      setFormError(message);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={isLoading ? undefined : onClose}
          className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          className="relative bg-white w-full max-w-lg rounded-2xl shadow-xl border border-zinc-100 flex flex-col max-h-[90vh] z-10"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4.5 border-b border-zinc-100 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Briefcase className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-zinc-900">
                {isEdit ? 'Edit Application' : 'Add Job Application'}
              </h2>
            </div>
            <button
              onClick={onClose}
              disabled={isLoading}
              className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-50 transition-colors disabled:opacity-50"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-600 font-medium">
                {formError}
              </div>
            )}

            {/* Row: Company & Position */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                  Company Name <span className="text-rose-500">*</span>
                </label>
                <CompanyCombobox
                  value={companyName}
                  companyId={companyId}
                  disabled={isLoading}
                  onChange={({ name, companyId: newCompanyId }) => {
                    setCompanyName(name);
                    setCompanyId(newCompanyId);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                  Role / Position <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    disabled={isLoading}
                    placeholder="e.g. Frontend Engineer"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="h-10 pl-9 pr-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
                  />
                  <Briefcase className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Row: Status & Applied Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                  Status <span className="text-rose-500">*</span>
                </label>
                <select
                  disabled={isLoading}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'applied' | 'interview' | 'offer' | 'rejected' | 'accepted')}
                  className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                  Applied Date <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    disabled={isLoading}
                    max={new Date().toISOString().split('T')[0]}
                    value={appliedDate}
                    onChange={(e) => setAppliedDate(e.target.value)}
                    className="h-10 pl-9 pr-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
                  />
                  <Calendar className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Row: Job Posting URL & Source */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                  Job Posting URL
                </label>
                <div className="relative">
                  <input
                    type="text"
                    disabled={isLoading}
                    placeholder="https://example.com/job"
                    value={jobUrl}
                    onChange={(e) => setJobUrl(e.target.value)}
                    className="h-10 pl-9 pr-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
                  />
                  <LinkIcon className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-400 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                  Job Source
                </label>
                <select
                  disabled={isLoading}
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50"
                >
                  <option value="">Select source...</option>
                  {SOURCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                Notes
              </label>
              <div className="relative">
                <textarea
                  disabled={isLoading}
                  rows={3}
                  placeholder="Interview stages, referral details, or company notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="py-2 pl-9 pr-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400 resize-none"
                />
                <FileText className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-400 pointer-events-none" />
              </div>
            </div>
          </form>

          {/* Footer Actions */}
          <div className="px-6 py-4.5 bg-zinc-50 border-t border-zinc-100 rounded-b-2xl flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="h-9 px-4 border border-zinc-200 hover:bg-zinc-100 text-zinc-700 font-semibold rounded-lg text-xs transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isLoading}
              className="h-9 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-md shadow-emerald-600/10 disabled:opacity-50 disabled:pointer-events-none"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  {isEdit ? 'Update Application' : 'Save Application'}
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
