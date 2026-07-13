'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Check } from 'lucide-react';
import CompanyAvatar from '@/components/ui/company-avatar';

interface CompanyOption {
  id: string;
  name: string;
  logoUrl?: string | null;
}

interface CompanyComboboxProps {
  value: string; // company name text
  companyId: string | null; // linked company id, if any
  onChange: (value: { name: string; companyId: string | null }) => void;
  disabled?: boolean;
}

export default function CompanyCombobox({ value, companyId, onChange, disabled }: CompanyComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<CompanyOption[]>([]);
  const [menuRect, setMenuRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const query = value.trim();
    const timer = setTimeout(async () => {
      if (!query || !isOpen) {
        setResults([]);
        return;
      }
      try {
        const res = await fetch(`/api/companies?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (res.ok) setResults(data.companies || []);
      } catch {
        setResults([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [value, isOpen]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function updateRect() {
      if (!inputRef.current) return;
      const rect = inputRef.current.getBoundingClientRect();
      setMenuRect({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    }

    updateRect();
    window.addEventListener('scroll', updateRect, true);
    window.addEventListener('resize', updateRect);
    return () => {
      window.removeEventListener('scroll', updateRect, true);
      window.removeEventListener('resize', updateRect);
    };
  }, [isOpen]);

  const showMenu = isOpen && results.length > 0 && menuRect;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          required
          disabled={disabled}
          placeholder="e.g. Google"
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange({ name: e.target.value, companyId: null });
            setIsOpen(true);
          }}
          className="h-10 pl-9 pr-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
        />
        <Building2 className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-400 pointer-events-none" />
      </div>

      {showMenu &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ position: 'fixed', top: menuRect.top, left: menuRect.left, width: menuRect.width }}
            className="z-[100] bg-white border border-zinc-150 rounded-lg shadow-lg max-h-56 overflow-y-auto py-1"
          >
            {results.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  onChange({ name: option.name, companyId: option.id });
                  setIsOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-zinc-50 transition-colors text-left"
              >
                <CompanyAvatar name={option.name} logoUrl={option.logoUrl} size="sm" />
                <span className="text-sm text-zinc-800 font-medium truncate flex-1">{option.name}</span>
                {companyId === option.id && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
