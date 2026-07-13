'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Building2, Globe, MapPin, FileText, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface CompanyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  company?: {
    id: string;
    name: string;
    website?: string | null;
    location?: string | null;
    notes?: string | null;
  };
}

export default function CompanyModal({ isOpen, onClose, onSuccess, company }: CompanyModalProps) {
  const router = useRouter();
  const isEdit = !!company;

  const [name, setName] = useState(company?.name || '');
  const [website, setWebsite] = useState(company?.website || '');
  const [location, setLocation] = useState(company?.location || '');
  const [notes, setNotes] = useState(company?.notes || '');

  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Company name is required.');
      return;
    }

    let normalizedWebsite = website.trim();
    if (normalizedWebsite) {
      if (!/^https?:\/\//i.test(normalizedWebsite)) {
        normalizedWebsite = 'https://' + normalizedWebsite;
      }
      try {
        new URL(normalizedWebsite);
      } catch {
        setFormError('Please enter a valid website (e.g. https://example.com).');
        return;
      }
    }

    setIsLoading(true);

    try {
      const response = await fetch(
        isEdit ? `/api/companies/${company.id}` : '/api/companies',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            website: normalizedWebsite || null,
            location: location.trim() || null,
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
      const message = err instanceof Error ? err.message : 'An error occurred while saving the company.';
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
                <Building2 className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-zinc-900">
                {isEdit ? 'Edit Company' : 'Add Company'}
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

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                Company Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  disabled={isLoading}
                  placeholder="e.g. Google"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 pl-9 pr-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
                />
                <Building2 className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-400 pointer-events-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">Website</label>
                <div className="relative">
                  <input
                    type="text"
                    disabled={isLoading}
                    placeholder="https://example.com"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="h-10 pl-9 pr-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
                  />
                  <Globe className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-400 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">Location</label>
                <div className="relative">
                  <input
                    type="text"
                    disabled={isLoading}
                    placeholder="e.g. San Francisco, CA"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="h-10 pl-9 pr-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
                  />
                  <MapPin className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-400 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">Notes</label>
              <div className="relative">
                <textarea
                  disabled={isLoading}
                  rows={3}
                  placeholder="Contacts, hiring managers, culture notes..."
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
                  {isEdit ? 'Update Company' : 'Save Company'}
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
