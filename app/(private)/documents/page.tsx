'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  FileText,
  Folder,
  FolderPlus,
  Plus,
  Search,
  Download,
  MoreVertical,
  Trash2,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Loader2,
  SlidersHorizontal,
  ArrowUpDown,
  Tag,
  Star,
  HardDrive,
  Calendar,
  X,
  FileDown
} from 'lucide-react';
import DocumentModal from '@/components/documents/document-modal';
import FolderModal from '@/components/documents/folder-modal';
import CompanyAvatar from '@/components/ui/company-avatar';
import { motion, AnimatePresence } from 'framer-motion';

interface DocumentItem {
  id: string;
  name: string;
  type: 'resume' | 'cover_letter' | 'other';
  folder: string;
  isDefault: boolean;
  storageKey: string;
  sizeBytes: number;
  mimeType: string;
  tags: string[];
  description: string | null;
  uploadedAt: string;
  updatedAt: string;
  companyName: string | null;
  companyLogoUrl: string | null;
  applicationRole: string | null;
}

interface StatsData {
  total: number;
  resumes: number;
  coverLetters: number;
  other: number;
  storageUsedBytes: number;
  storageLimitBytes: number;
  foldersCount: number;
  foldersList: string[];
}

export default function DocumentsPage() {
  // Page states
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [stats, setStats] = useState<StatsData>({
    total: 0,
    resumes: 0,
    coverLetters: 0,
    other: 0,
    storageUsedBytes: 0,
    storageLimitBytes: 1024 * 1024 * 1024,
    foldersCount: 1,
    foldersList: [],
  });

  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'resume' | 'cover_letter' | 'other'>('all');
  const [currentFolder, setCurrentFolder] = useState<string>(''); // empty means root
  const [sortBy, setSortBy] = useState('recently_updated');

  // Modals & Menu states
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Action/Confirm states
  const [deletingDoc, setDeletingDoc] = useState<DocumentItem | null>(null);
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [showTagFilter, setShowTagFilter] = useState(false);
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);

  // Custom folder creation (for empty session-based folders)
  const [sessionFolders, setSessionFolders] = useState<string[]>([]);

  // Inline edit states
  const [editFolder, setEditFolder] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editTagInput, setEditTagInput] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Fetch documents from API
  const fetchDocuments = useCallback(async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams({
        q: searchQuery,
        sort: sortBy,
        type: activeTab,
      });
      // Do not filter by folder at the API level if we want a full clientside experience
      // or if we are searching, because searching should search globally!
      const res = await fetch(`/api/documents?${queryParams.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setDocuments(data.documents || []);
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, sortBy, activeTab]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Handle hotkeys (⌘ K to focus search)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('search-docs')?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Format File Size
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Format Relative Time
  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      const hours = Math.floor(diffTime / (1000 * 60 * 60));
      if (hours === 0) return 'Just now';
      return `${hours} hours ago`;
    }
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Create empty folder in session
  const handleCreateFolder = (name: string) => {
    if (!sessionFolders.includes(name) && !stats.foldersList.includes(name)) {
      setSessionFolders([...sessionFolders, name]);
    }
  };

  // Delete document handler
  const handleDeleteConfirm = async () => {
    if (!deletingDoc) return;
    try {
      const res = await fetch(`/api/documents/${deletingDoc.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchDocuments();
      }
    } catch (err) {
      console.error('Failed to delete document:', err);
    } finally {
      setDeletingDoc(null);
    }
  };

  // Toggle default resume state
  const handleToggleDefaultResume = async (doc: DocumentItem) => {
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isDefault: !doc.isDefault }),
      });
      if (res.ok) {
        fetchDocuments();
      }
    } catch (err) {
      console.error('Failed to update resume default status:', err);
    }
  };

  // Edit details handler
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;

    try {
      const res = await fetch(`/api/documents/${editingDoc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: editFolder,
          description: editDesc,
          tags: editTags,
        }),
      });
      if (res.ok) {
        fetchDocuments();
        setEditingDoc(null);
      }
    } catch (err) {
      console.error('Failed to update document details:', err);
    }
  };

  // Add tag inline helper
  const handleAddEditTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = editTagInput.trim().toLowerCase();
      if (val && !editTags.includes(val)) {
        setEditTags([...editTags, val]);
        setEditTagInput('');
      }
    }
  };

  // All folders combined (from real documents + empty session folders)
  const allFolders = useMemo(() => {
    const fromDocs = new Set(documents.map((d) => d.folder));
    sessionFolders.forEach((f) => fromDocs.add(f));
    fromDocs.delete('General'); // General is treated as root/loose
    return Array.from(fromDocs);
  }, [documents, sessionFolders]);

  // Dynamic document tags
  const allTags = useMemo(() => {
    const tagsSet = new Set<string>();
    documents.forEach((d) => d.tags.forEach((t) => tagsSet.add(t)));
    return Array.from(tagsSet);
  }, [documents]);

  // Clientside filtering logic for directories
  const displayedItems = useMemo(() => {
    let items = [...documents];

    // Filter by tag if selected
    if (selectedTagFilter) {
      items = items.filter((d) => d.tags.includes(selectedTagFilter));
    }

    // Tab 'all' displays a directory folder structure
    if (activeTab === 'all') {
      if (currentFolder === '') {
        // We are at root: Show folder rows + loose files (files in 'General' or empty)
        const foldersInRoot = allFolders.map((fName) => {
          // Find stats for this virtual folder
          const filesInFolder = documents.filter((d) => d.folder === fName);
          const lastUpdated = filesInFolder.length > 0
            ? filesInFolder.reduce((latest, current) =>
              new Date(current.updatedAt) > new Date(latest.updatedAt) ? current : latest
            ).updatedAt
            : new Date().toISOString();

          return {
            id: `folder-${fName}`,
            name: fName,
            isFolder: true,
            updatedAt: lastUpdated,
          };
        });

        const looseFiles = items.filter((d) => d.folder === 'General' || !d.folder);
        return [...foldersInRoot, ...looseFiles];
      } else {
        // We are inside a virtual folder: show files matching currentFolder
        return items.filter((d) => d.folder === currentFolder);
      }
    } else {
      // For typed tabs (Resumes, Cover Letters, Other), show flat list
      return items;
    }
  }, [documents, activeTab, currentFolder, allFolders, selectedTagFilter]);

  // Paginated items
  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return displayedItems.slice(startIndex, startIndex + itemsPerPage);
  }, [displayedItems, currentPage]);

  const totalPages = Math.ceil(displayedItems.length / itemsPerPage);

  // Storage calculation
  const storagePercentage = useMemo(() => {
    return Math.min(100, (stats.storageUsedBytes / stats.storageLimitBytes) * 100);
  }, [stats]);

  // Icon selector by file extension
  const getFileIconColor = (filename: string) => {
    const ext = filename.substring(filename.lastIndexOf('.')).toLowerCase();
    if (ext === '.pdf') return { bg: 'bg-rose-50 border-rose-150', text: 'text-rose-600' };
    if (['.doc', '.docx'].includes(ext)) return { bg: 'bg-blue-50 border-blue-150', text: 'text-blue-600' };
    if (ext === '.pptx') return { bg: 'bg-amber-50 border-amber-150', text: 'text-amber-600' };
    if (['.png', '.jpg', '.jpeg'].includes(ext)) return { bg: 'bg-teal-50 border-teal-150', text: 'text-teal-600' };
    return { bg: 'bg-zinc-50 border-zinc-150', text: 'text-zinc-600' };
  };

  return (
    <div className="space-y-6 select-none pb-12">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-zinc-100 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 font-sans">Documents</h1>
          <p className="text-xs text-zinc-500 mt-1 font-sans">
            Store and organize your resumes, cover letters and other application files.
          </p>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2">
          {/* Search Inputs (desktop inline) */}
          <div className="relative hidden md:block">
            <input
              id="search-docs"
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8.5 pl-8 pr-12 w-56 border border-zinc-200 rounded-lg text-xs placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 transition-all bg-white"
            />
            <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
            <kbd className="absolute right-2.5 top-2 px-1.5 py-0.5 border border-zinc-200 rounded text-[9px] font-bold text-zinc-400 font-sans shadow-sm select-none">
              ⌘K
            </kbd>
          </div>

          <button
            onClick={() => setIsNewFolderOpen(true)}
            className="px-3 py-1.5 border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer active:scale-95 duration-100"
          >
            <FolderPlus className="w-4 h-4 text-zinc-500" />
            <span>New Folder</span>
          </button>

          <button
            onClick={() => setIsUploadOpen(true)}
            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer active:scale-95 duration-100 flex items-center gap-1.5"
          >
            <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
            <span>Upload</span>
          </button>
        </div>
      </div>

      {/* Mobile Search bar */}
      <div className="relative md:hidden block">
        <input
          type="text"
          placeholder="Search documents..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-10 pl-9 pr-4 w-full border border-zinc-200 rounded-xl text-sm bg-white focus:outline-none focus:border-emerald-600 transition-all"
        />
        <Search className="absolute left-3 top-3 w-4 h-4 text-zinc-400 pointer-events-none" />
      </div>

      {/* 2. Summary Grid (Mockup V2 Row of 5 Cards) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {/* Tile 1: All Documents */}
        <div className="bg-white border border-zinc-150 rounded-2xl p-4 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[96px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider leading-none">All Documents</span>
            <div className="w-7 h-7 rounded-lg bg-zinc-50 text-zinc-400 border border-zinc-100 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <h3 className="text-2xl font-extrabold text-zinc-800 font-mono tracking-tight">{stats.total}</h3>
            <p className="text-[9px] text-zinc-400 font-bold mt-0.5">Across {allFolders.length + 1} folders</p>
          </div>
        </div>

        {/* Tile 2: Resumes */}
        <div className="bg-white border border-zinc-150 rounded-2xl p-4 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[96px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider leading-none">Resumes</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-500 border border-blue-100 flex items-center justify-center">
              <FileText className="w-4 h-4 text-blue-500" />
            </div>
          </div>
          <div className="mt-2.5">
            <h3 className="text-2xl font-extrabold text-zinc-800 font-mono tracking-tight">{stats.resumes}</h3>
            <p className="text-[9px] text-zinc-400 font-bold mt-0.5">Primary application asset</p>
          </div>
        </div>

        {/* Tile 3: Cover Letters */}
        <div className="bg-white border border-zinc-150 rounded-2xl p-4 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[96px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider leading-none">Cover Letters</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-500 border border-emerald-100 flex items-center justify-center">
              <FileText className="w-4 h-4 text-emerald-500" />
            </div>
          </div>
          <div className="mt-2.5">
            <h3 className="text-2xl font-extrabold text-zinc-800 font-mono tracking-tight">{stats.coverLetters}</h3>
            <p className="text-[9px] text-zinc-400 font-bold mt-0.5">Contextual drafts</p>
          </div>
        </div>

        {/* Tile 4: Other Documents */}
        <div className="bg-white border border-zinc-150 rounded-2xl p-4 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[96px]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider leading-none">Other Documents</span>
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-500 border border-purple-100 flex items-center justify-center">
              <FileText className="w-4 h-4 text-purple-500" />
            </div>
          </div>
          <div className="mt-2.5">
            <h3 className="text-2xl font-extrabold text-zinc-800 font-mono tracking-tight">{stats.other}</h3>
            <p className="text-[9px] text-zinc-400 font-bold mt-0.5">Transcripts & reference</p>
          </div>
        </div>

        {/* Tile 5: Storage Used (Meter) */}
        <div className="bg-white border border-zinc-150 rounded-2xl p-4 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[96px] col-span-2 md:col-span-1">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider leading-none">Storage Used</span>
            <div className="w-7 h-7 rounded-lg bg-zinc-50 text-zinc-500 border border-zinc-100 flex items-center justify-center">
              <HardDrive className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex justify-between items-baseline mb-1">
              <span className="text-xs font-black text-zinc-800 leading-none">
                {formatSize(stats.storageUsedBytes)}
              </span>
              <span className="text-[9px] font-extrabold text-zinc-400 uppercase leading-none">
                / 1 GB
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-zinc-100 h-2 rounded-full overflow-hidden border border-zinc-200">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${storagePercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs, Sorters, and Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-b border-zinc-150">
        {/* Navigation Tabs */}
        <div className="flex gap-4">
          {[
            { value: 'all', label: 'All Documents' },
            { value: 'resume', label: 'Resumes' },
            { value: 'cover_letter', label: 'Cover Letters' },
            { value: 'other', label: 'Other' },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setActiveTab(tab.value as 'all' | 'resume' | 'cover_letter' | 'other');
                setCurrentFolder(''); // reset directory drilldown on tab switch
                setSelectedTagFilter(null);
                setCurrentPage(1);
              }}
              className={`pb-3 text-xs font-bold transition-all relative border-b-2 cursor-pointer
                ${activeTab === tab.value
                  ? 'border-emerald-600 text-emerald-700 font-extrabold'
                  : 'border-transparent text-zinc-400 hover:text-zinc-700'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Sorting, Filtering Controls */}
        <div className="flex items-center gap-2 pb-3 md:pb-3">
          {/* Tag Filter Toggle */}
          <div className="relative">
            <button
              onClick={() => setShowTagFilter(!showTagFilter)}
              className={`h-8 px-2.5 border rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 duration-100 transition-colors
                ${selectedTagFilter
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-600'
                }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>{selectedTagFilter ? `Tag: ${selectedTagFilter}` : 'Filter'}</span>
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>

            {showTagFilter && (
              <div className="absolute right-0 mt-1.5 z-20 bg-white border border-zinc-150 rounded-lg shadow-lg py-1.5 w-40 max-h-56 overflow-y-auto">
                <p className="px-2.5 py-1 text-[9px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100 mb-1 leading-none">
                  Filter by Tag
                </p>
                <button
                  onClick={() => { setSelectedTagFilter(null); setShowTagFilter(false); }}
                  className="w-full px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-50 text-left font-bold"
                >
                  Clear filter
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => { setSelectedTagFilter(tag); setShowTagFilter(false); }}
                    className={`w-full px-2.5 py-1.5 text-xs hover:bg-zinc-50 text-left truncate block
                      ${selectedTagFilter === tag ? 'text-emerald-700 font-extrabold bg-emerald-50/30' : 'text-zinc-600'}`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sort Selector */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-8 pl-8.5 pr-8 border border-zinc-200 rounded-lg text-xs font-bold text-zinc-700 bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
            >
              <option value="recently_updated">Recently Updated</option>
              <option value="name_asc">Name (A-Z)</option>
              <option value="name_desc">Name (Z-A)</option>
              <option value="size_asc">Size (Smallest)</option>
              <option value="size_desc">Size (Largest)</option>
            </select>
            <ArrowUpDown className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 4. Breadcrumbs (When in directory tree mode) */}
      {activeTab === 'all' && (
        <div className="flex items-center gap-1 text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
          <button
            onClick={() => setCurrentFolder('')}
            className={`hover:text-emerald-600 ${currentFolder === '' ? 'text-emerald-600 font-black' : ''}`}
          >
            Documents
          </button>

          {currentFolder !== '' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
              <span className="text-zinc-800 font-black">{currentFolder}</span>
              <button
                onClick={() => setCurrentFolder('')}
                className="ml-2 px-1 py-0.5 border border-zinc-200 hover:bg-zinc-50 hover:text-zinc-600 rounded text-[9px] font-bold text-zinc-400 flex items-center gap-1 cursor-pointer transition-colors"
              >
                Back to Root
              </button>
            </>
          )}
        </div>
      )}

      {/* 5. Loader Skeleton */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-20 bg-white border border-zinc-150 rounded-2xl shadow-xs min-h-[360px]">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <span className="text-xs text-zinc-400 font-semibold mt-3">Loading your document locker...</span>
        </div>
      ) : displayedItems.length === 0 ? (

        /* 6. Empty State */
        <div className="bg-white border border-zinc-150 border-dashed rounded-2xl p-12 text-center max-w-lg mx-auto shadow-sm flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-16 h-16 bg-zinc-50 text-zinc-400 border border-zinc-100 rounded-full flex items-center justify-center mb-6 shadow-inner">
            <FileText className="w-8 h-8 stroke-[1.5]" />
          </div>

          <h2 className="text-base font-bold text-zinc-700">Upload your first document</h2>
          <p className="text-xs text-zinc-400 mt-2 max-w-[320px] leading-relaxed mx-auto">
            Store your resumes, cover letters and transcripts in one place, easily linked to specific applications.
          </p>

          <button
            onClick={() => setIsUploadOpen(true)}
            className="mt-6 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer active:scale-95 duration-100 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Upload Document</span>
          </button>
        </div>
      ) : (

        /* 7. Documents List (Responsive Web Table vs Mobile List) */
        <div className="space-y-4">

          {/* A. WEB TABLE LAYOUT */}
          <div className="hidden md:block bg-white border border-zinc-150 rounded-2xl shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50/50 border-b border-zinc-100 h-10 text-[10px] font-bold text-zinc-400 uppercase tracking-widest select-none">
                  <th className="pl-6 w-[40%]">Name</th>
                  <th className="w-[12%]">Type</th>
                  <th className="w-[18%]">Linked To</th>
                  <th className="w-[15%]">Last Updated</th>
                  <th className="w-[10%]">Size</th>
                  <th className="pr-6 w-[5%] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {paginatedItems.map((item) => {
                  const isFolder = 'isFolder' in item;

                  if (isFolder) {
                    // Render virtual Folder Row
                    return (
                      <tr
                        key={item.id}
                        onClick={() => {
                          setCurrentFolder(item.name);
                          setCurrentPage(1);
                        }}
                        className="hover:bg-zinc-50/50 h-14 cursor-pointer group transition-colors duration-100"
                      >
                        <td className="pl-6 font-bold text-zinc-800">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                              <Folder className="w-4.5 h-4.5 fill-emerald-100" />
                            </div>
                            <span className="truncate group-hover:text-emerald-700 transition-colors">
                              {item.name}
                            </span>
                          </div>
                        </td>
                        <td className="font-extrabold text-zinc-400 uppercase tracking-wide">Folder</td>
                        <td className="text-zinc-400 font-semibold">-</td>
                        <td className="text-zinc-500 font-semibold">{formatRelativeTime(item.updatedAt)}</td>
                        <td className="text-zinc-400 font-semibold">-</td>
                        <td className="pr-6 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => {
                              // Delete folder by clearing tag/folder state from files
                              // In this implementation, folder is just a string, so we'd have to rename files.
                              // For simplicity, folders are deleted when empty or we let them delete loose files.
                              alert("Folders are deleted when empty. Delete the documents inside this folder to remove it.");
                            }}
                            className="p-1.5 text-zinc-300 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-all cursor-pointer mr-1"
                            title="Folder action details"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  const doc = item as DocumentItem;
                  const fileIcon = getFileIconColor(doc.name);

                  return (
                    <tr
                      key={doc.id}
                      className="hover:bg-zinc-50/30 h-14 group transition-colors duration-100"
                    >
                      {/* Name Column */}
                      <td className="pl-6">
                        <div className="flex items-center gap-3 min-w-0 pr-4">
                          <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${fileIcon.bg} ${fileIcon.text}`}>
                            <FileText className="w-4.5 h-4.5" />
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-zinc-800 truncate block max-w-[280px]">
                                {doc.name}
                              </span>

                              {/* Resume Default Badge */}
                              {doc.isDefault && (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-black rounded-full shadow-inner tracking-wide uppercase">
                                  Default
                                </span>
                              )}
                            </div>

                            {/* Document description / tags */}
                            <p className="text-[10px] text-zinc-400 truncate max-w-[280px] mt-0.5 font-medium leading-none">
                              {doc.description || (doc.tags.length > 0 ? `Tags: ${doc.tags.join(', ')}` : 'No description')}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Type Column */}
                      <td className="font-extrabold text-zinc-500 uppercase tracking-wide">
                        {doc.type.replace('_', ' ')}
                      </td>

                      {/* Linked To Column */}
                      <td>
                        {doc.companyName ? (
                          <div className="flex items-center gap-2">
                            <CompanyAvatar name={doc.companyName} logoUrl={doc.companyLogoUrl} size="sm" />
                            <div className="min-w-0">
                              <span className="font-bold text-zinc-800 text-[11px] truncate block leading-none">
                                {doc.companyName}
                              </span>
                              {doc.applicationRole && (
                                <span className="text-[9px] text-zinc-400 font-semibold truncate block mt-0.5 leading-none">
                                  {doc.applicationRole}
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-zinc-400 font-semibold">General</span>
                        )}
                      </td>

                      {/* Last Updated Column */}
                      <td className="text-zinc-500 font-semibold">
                        {formatRelativeTime(doc.updatedAt)}
                      </td>

                      {/* Size Column */}
                      <td className="text-zinc-500 font-semibold">
                        {formatSize(doc.sizeBytes)}
                      </td>

                      {/* Actions Column */}
                      <td className="pr-6 text-right">
                        <div className="flex items-center justify-end gap-1 relative">
                          <button
                            onClick={() => window.open(`/api/documents/download/${doc.id}`)}
                            className="p-1.5 text-zinc-400 hover:text-emerald-700 rounded-lg hover:bg-zinc-50 transition-all cursor-pointer"
                            title="Download File"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setActiveMenuId(activeMenuId === doc.id ? null : doc.id)}
                            className={`p-1.5 rounded-lg hover:bg-zinc-50 transition-all cursor-pointer
                              ${activeMenuId === doc.id ? 'text-zinc-800 bg-zinc-50' : 'text-zinc-400 hover:text-zinc-700'}`}
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>

                          {/* Action Dropdown Menu */}
                          {activeMenuId === doc.id && (
                            <>
                              {/* Click-out backdrop */}
                              <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />

                              <div className="absolute right-0 top-8 z-20 bg-white border border-zinc-150 rounded-lg shadow-lg py-1 w-44 text-left">
                                {doc.type === 'resume' && (
                                  <button
                                    onClick={() => {
                                      handleToggleDefaultResume(doc);
                                      setActiveMenuId(null);
                                    }}
                                    className="w-full px-3.5 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors flex items-center gap-2 font-bold cursor-pointer"
                                  >
                                    <Star className={`w-3.5 h-3.5 ${doc.isDefault ? 'fill-amber-400 text-amber-500' : 'text-zinc-400'}`} />
                                    <span>{doc.isDefault ? 'Remove Default' : 'Set as Default'}</span>
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    setEditingDoc(doc);
                                    setEditFolder(doc.folder);
                                    setEditDesc(doc.description || '');
                                    setEditTags(doc.tags);
                                    setActiveMenuId(null);
                                  }}
                                  className="w-full px-3.5 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors flex items-center gap-2 font-bold cursor-pointer"
                                >
                                  <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
                                  <span>Edit Details</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setDeletingDoc(doc);
                                    setActiveMenuId(null);
                                  }}
                                  className="w-full px-3.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50/50 transition-colors flex items-center gap-2 font-bold border-t border-zinc-100 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                  <span>Delete File</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* B. MOBILE LIST LAYOUT */}
          <div className="block md:hidden space-y-3.5">
            {/* List folders first if in 'all' view */}
            {activeTab === 'all' && currentFolder === '' && allFolders.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Folders</h4>
                <div className="grid grid-cols-2 gap-2">
                  {allFolders.map((fName) => (
                    <div
                      key={fName}
                      onClick={() => setCurrentFolder(fName)}
                      className="bg-white border border-zinc-150 p-3 rounded-xl flex items-center gap-2.5 cursor-pointer hover:bg-zinc-50 active:scale-98 transition-all"
                    >
                      <Folder className="w-4.5 h-4.5 text-emerald-600 fill-emerald-50 shrink-0" />
                      <span className="text-xs font-bold text-zinc-800 truncate">{fName}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* List Documents */}
            <div className="space-y-2.5">
              <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                {currentFolder ? `Folder: ${currentFolder}` : 'Recent Documents'}
              </h4>

              {paginatedItems.filter(item => !('isFolder' in item)).map((item) => {
                const doc = item as DocumentItem;
                const fileIcon = getFileIconColor(doc.name);

                return (
                  <div
                    key={doc.id}
                    className="bg-white border border-zinc-150 p-3.5 rounded-xl space-y-3.5 shadow-2xs relative"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-8.5 h-8.5 rounded-lg border flex items-center justify-center shrink-0 ${fileIcon.bg} ${fileIcon.text}`}>
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-zinc-800 truncate block max-w-[180px]">
                              {doc.name}
                            </span>
                            {doc.isDefault && (
                              <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[8px] font-black rounded-full">
                                DEFAULT
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-zinc-400 font-semibold">
                            {doc.type.replace('_', ' ').toUpperCase()} • {formatSize(doc.sizeBytes)}
                          </span>
                        </div>
                      </div>

                      {/* Actions Trigger */}
                      <button
                        onClick={() => setActiveMenuId(activeMenuId === doc.id ? null : doc.id)}
                        className="p-1 text-zinc-400 hover:text-zinc-700 rounded-lg hover:bg-zinc-50"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {/* Dropdown Menu on Mobile */}
                      {activeMenuId === doc.id && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />
                          <div className="absolute right-3.5 top-10 z-20 bg-white border border-zinc-150 rounded-lg shadow-lg py-1 w-40 text-left">
                            <button
                              onClick={() => {
                                window.open(`/api/documents/download/${doc.id}`);
                                setActiveMenuId(null);
                              }}
                              className="w-full px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 font-semibold"
                            >
                              <Download className="w-3.5 h-3.5 text-zinc-400" />
                              <span>Download</span>
                            </button>
                            {doc.type === 'resume' && (
                              <button
                                onClick={() => {
                                  handleToggleDefaultResume(doc);
                                  setActiveMenuId(null);
                                }}
                                className="w-full px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 font-semibold"
                              >
                                <Star className="w-3.5 h-3.5 text-amber-500" />
                                <span>{doc.isDefault ? 'Remove Default' : 'Set default'}</span>
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setEditingDoc(doc);
                                setEditFolder(doc.folder);
                                setEditDesc(doc.description || '');
                                setEditTags(doc.tags);
                                setActiveMenuId(null);
                              }}
                              className="w-full px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 font-semibold"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
                              <span>Edit details</span>
                            </button>
                            <button
                              onClick={() => {
                                setDeletingDoc(doc);
                                setActiveMenuId(null);
                              }}
                              className="w-full px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-semibold border-t border-zinc-100"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Linked Entity Logo/Role details on mobile card */}
                    {doc.companyName && (
                      <div className="bg-zinc-50 border border-zinc-150 rounded-xl p-2 flex items-center gap-2 text-[10px]">
                        <CompanyAvatar name={doc.companyName} logoUrl={doc.companyLogoUrl} size="sm" />
                        <span className="font-bold text-zinc-700">
                          Linked: {doc.companyName} {doc.applicationRole && `(${doc.applicationRole})`}
                        </span>
                      </div>
                    )}

                    {/* Footer description / tags */}
                    {(doc.description || doc.tags.length > 0) && (
                      <div className="text-[10px] text-zinc-500 space-y-1 pt-1 border-t border-zinc-100">
                        {doc.description && <p className="leading-relaxed">{doc.description}</p>}
                        {doc.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {doc.tags.map(t => (
                              <span key={t} className="px-1.5 py-0.5 bg-zinc-100 border border-zinc-150 rounded text-[8px] font-bold text-zinc-500 uppercase">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 select-none">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, displayedItems.length)} of {displayedItems.length} documents
              </span>

              <div className="flex items-center gap-1">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                  className="px-2.5 py-1 border border-zinc-200 hover:bg-zinc-50 rounded-lg text-xs font-bold text-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  Prev
                </button>

                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-7 h-7 rounded-lg text-xs font-black transition-all cursor-pointer
                      ${currentPage === i + 1
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'border border-transparent text-zinc-500 hover:bg-zinc-50'
                      }`}
                  >
                    {i + 1}
                  </button>
                ))}

                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                  className="px-2.5 py-1 border border-zinc-200 hover:bg-zinc-50 rounded-lg text-xs font-bold text-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 8. Mobile FAB trigger */}
      <div className="md:hidden fixed bottom-20 right-4 z-40">
        <button
          onClick={() => setIsUploadOpen(true)}
          className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg hover:bg-emerald-700 active:scale-95 transition-all cursor-pointer border border-emerald-500/20"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
      </div>

      {/* 9. Upload Modal Dialogue */}
      {isUploadOpen && (
        <DocumentModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          onSuccess={fetchDocuments}
          foldersList={stats.foldersList}
          defaultFolder={currentFolder || 'General'}
        />
      )}

      {/* 10. Folder Modal Dialogue */}
      {isNewFolderOpen && (
        <FolderModal
          isOpen={isNewFolderOpen}
          onClose={() => setIsNewFolderOpen(false)}
          onCreate={(name) => {
            handleCreateFolder(name);
            // Navigate directly into the newly created folder
            setCurrentFolder(name);
            setActiveTab('all');
          }}
        />
      )}

      {/* 11. Custom Confirm Delete Dialog */}
      {deletingDoc && (
        <AnimatePresence>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeletingDoc(null)}
              className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-white w-full max-w-sm rounded-2xl shadow-xl border border-zinc-100 p-5 z-10 space-y-4"
            >
              <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shadow-inner">
                <Trash2 className="w-5 h-5 text-rose-500" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-zinc-900 leading-none">Delete Document?</h3>
                <p className="text-xs text-zinc-400 leading-normal font-semibold">
                  Are you sure you want to delete <span className="text-zinc-800 font-extrabold">{deletingDoc.name}</span>? This action is permanent.
                </p>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  onClick={() => setDeletingDoc(null)}
                  className="px-3.5 py-2 border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-700 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer active:scale-95 duration-100"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        </AnimatePresence>
      )}

      {/* 12. Edit Metadata Modal Dialogue */}
      {editingDoc && (
        <AnimatePresence>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingDoc(null)}
              className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-white w-full max-w-md rounded-2xl shadow-xl border border-zinc-100 z-10 flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <SlidersHorizontal className="w-4.5 h-4.5" />
                  </div>
                  <h2 className="text-sm font-bold text-zinc-900">Edit Document details</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-50 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
                {/* Folder Select */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                    Folder
                  </label>
                  <select
                    value={editFolder}
                    onChange={(e) => setEditFolder(e.target.value)}
                    className="w-full h-10 px-3 border border-zinc-200 rounded-lg text-xs font-bold text-zinc-700 bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
                  >
                    <option value="General">General (Root)</option>
                    {stats.foldersList.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                    {sessionFolders.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                {/* Edit Tags */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                    Tags
                  </label>
                  <input
                    type="text"
                    placeholder="Type and press Enter to add..."
                    value={editTagInput}
                    onChange={(e) => setEditTagInput(e.target.value)}
                    onKeyDown={handleAddEditTag}
                    className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 transition-all bg-white"
                  />
                  {editTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1.5">
                      {editTags.map((tag, i) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-full text-[10px] font-bold text-zinc-600 flex items-center gap-1.5 cursor-pointer transition-colors"
                          onClick={() => setEditTags(editTags.filter((_, idx) => idx !== i))}
                        >
                          {tag}
                          <X className="w-2.5 h-2.5 text-zinc-400 hover:text-zinc-600" />
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Add a description about this document..."
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="p-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 transition-all bg-white resize-none"
                  />
                </div>

                {/* Buttons */}
                <div className="flex justify-end gap-2.5 pt-2 border-t border-zinc-100 mt-4">
                  <button
                    type="button"
                    onClick={() => setEditingDoc(null)}
                    className="px-3.5 py-2 border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-700 rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer active:scale-95 duration-100"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        </AnimatePresence>
      )}
    </div>
  );
}
