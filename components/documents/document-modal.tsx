'use client';

import { useState, useEffect, useRef } from 'react';
import { motion as framerMotion, AnimatePresence as FramerAnimatePresence } from 'framer-motion';
import { 
  X, 
  Upload, 
  FileText, 
  Check, 
  Building2, 
  ChevronDown, 
  Plus, 
  Sparkles, 
  CheckCircle2, 
  FolderOpen 
} from 'lucide-react';
import CompanyAvatar from '@/components/ui/company-avatar';

interface ApplicationOption {
  id: string;
  companyName: string;
  role: string;
  logoUrl?: string | null;
  companyId?: string | null;
}

interface DocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  foldersList?: string[];
  defaultFolder?: string;
}

const FILE_TYPE_OPTIONS = [
  { value: 'resume', label: 'Resume' },
  { value: 'cover_letter', label: 'Cover Letter' },
  { value: 'other', label: 'Other Document' },
];

export default function DocumentModal({
  isOpen,
  onClose,
  onSuccess,
  foldersList = [],
  defaultFolder = 'General',
}: DocumentModalProps) {
  // Form State
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<'resume' | 'cover_letter' | 'other'>('resume');
  const [folder, setFolder] = useState(defaultFolder);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [description, setDescription] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  // UI state
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [mobileStep, setMobileStep] = useState(1); // 1 = Upload details, 2 = Tags & folder, 3 = Success
  const [isMobile, setIsMobile] = useState(false);

  // Applications search & dropdown state
  const [apps, setApps] = useState<ApplicationOption[]>([]);
  const [appSearch, setAppSearch] = useState('');
  const [isAppDropdownOpen, setIsAppDropdownOpen] = useState(false);
  const appContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset form helper
  const resetForm = () => {
    setFile(null);
    setType('resume');
    setFolder(defaultFolder);
    setApplicationId(null);
    setCompanyId(null);
    setTags([]);
    setTagInput('');
    setDescription('');
    setIsDefault(false);
    setMobileStep(1);
    setFormError(null);
  };

  // Fetch applications on open
  useEffect(() => {
    if (!isOpen) return;
    
    async function fetchApps() {
      try {
        const res = await fetch('/api/applications?limit=100');
        const data = await res.json();
        if (res.ok && data.applications) {
          setApps(data.applications);
        }
      } catch (err) {
        console.error('Error fetching applications for document mapping:', err);
      }
    }
    fetchApps();
    
    // Check if on mobile view
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen]);

  // Click outside listener for app search combobox
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (appContainerRef.current && !appContainerRef.current.contains(event.target as Node)) {
        setIsAppDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen) return null;

  // File Drop Handling
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setFormError(null);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      validateAndSetFile(droppedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (f: File) => {
    const allowedExtensions = ['.pdf', '.doc', '.docx', '.pptx', '.png', '.jpg', '.jpeg', '.txt'];
    const ext = f.name.substring(f.name.lastIndexOf('.')).toLowerCase();
    
    if (!allowedExtensions.includes(ext) && !f.type.startsWith('image/')) {
      setFormError('Unsupported file type. Please upload PDF, Word (DOC/DOCX), PowerPoint (PPTX), Text, or Images.');
      return;
    }

    if (f.size > 10 * 1024 * 1024) {
      setFormError('File size exceeds the 10MB limit.');
      return;
    }

    setFile(f);
  };

  // Tag list helpers
  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = tagInput.trim().toLowerCase();
      if (val && !tags.includes(val)) {
        setTags([...tags, val]);
        setTagInput('');
      }
    }
  };

  const handleRemoveTag = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  // Submit flow
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setFormError('Please select a file to upload.');
      return;
    }
    
    setIsLoading(true);
    setFormError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', type);
      formData.append('folder', folder);
      if (applicationId) formData.append('applicationId', applicationId);
      if (companyId) formData.append('companyId', companyId);
      formData.append('tags', tags.join(','));
      formData.append('description', description);
      formData.append('isDefault', String(isDefault));

      const response = await fetch('/api/documents', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to upload document.');
      }

      setIsLoading(false);
      
      // Step to mobile success screen or trigger success instantly for desktop
      if (isMobile) {
        setMobileStep(3);
      } else {
        onSuccess?.();
        resetForm();
        onClose();
      }
    } catch (err: unknown) {
      setIsLoading(false);
      const message = err instanceof Error ? err.message : 'An error occurred during upload.';
      setFormError(message);
    }
  };

  // Filtering applications for selection
  const filteredApps = apps.filter((app) =>
    app.companyName.toLowerCase().includes(appSearch.toLowerCase()) ||
    app.role.toLowerCase().includes(appSearch.toLowerCase())
  );

  const selectedApp = apps.find((a) => a.id === applicationId);

  // Format File Size
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <FramerAnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 select-none">
        {/* Backdrop overlay */}
        <framerMotion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={isLoading ? undefined : () => { resetForm(); onClose(); }}
          className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm"
        />

        {/* Modal Window Container */}
        <framerMotion.div
          initial={{ opacity: 0, scale: isMobile ? 1 : 0.96, y: isMobile ? 100 : 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: isMobile ? 1 : 0.96, y: isMobile ? 100 : 8 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`relative bg-white w-full shadow-2xl border border-zinc-100 flex flex-col z-10 
            ${isMobile 
              ? 'h-[100dvh] rounded-none' 
              : 'max-w-3xl h-[85vh] max-h-[640px] rounded-2xl'
            }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4.5 border-b border-zinc-100 shrink-0 bg-white z-10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Upload className="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-zinc-900 leading-none">Upload Document</h2>
                {isMobile && mobileStep < 3 && (
                  <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mt-1">
                    Step {mobileStep} of 2
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={() => { resetForm(); onClose(); }}
              disabled={isLoading}
              className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-50 transition-colors disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form / Scroll Container */}
          <div className="flex-1 overflow-y-auto min-h-0 bg-zinc-50/30">
            {formError && (
              <div className="m-6 mb-0 p-3.5 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-600 font-medium">
                {formError}
              </div>
            )}

            {/* A. MOBILE VIEW MULTI-STEP */}
            {isMobile ? (
              <div className="p-6 h-full flex flex-col justify-between">
                
                {/* Step 1: Core details & File selection */}
                {mobileStep === 1 && (
                  <div className="space-y-5">
                    {/* Drag / Drop Area */}
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-150 flex flex-col items-center justify-center min-h-[140px]
                        ${file 
                          ? 'border-emerald-500 bg-emerald-50/20' 
                          : 'border-zinc-200 hover:border-emerald-600 bg-white hover:bg-zinc-50/50'
                        }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        onChange={handleFileSelect}
                      />
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 shadow-inner
                        ${file ? 'bg-emerald-100 text-emerald-600' : 'bg-zinc-50 text-zinc-400'}`}>
                        {file ? <Check className="w-5 h-5 stroke-[2.5]" /> : <Upload className="w-5 h-5" />}
                      </div>
                      {file ? (
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-zinc-800 truncate max-w-[240px]">{file.name}</p>
                          <p className="text-[10px] text-zinc-400 font-medium">{formatSize(file.size)}</p>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-zinc-700">Tap to upload file</p>
                          <p className="text-[9px] text-zinc-400">PDF, Word, PPTX, Images or Text (Max 10MB)</p>
                        </div>
                      )}
                    </div>

                    {/* Document Type Selection */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        Document Type *
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {FILE_TYPE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setType(opt.value as 'resume' | 'cover_letter' | 'other');
                              if (opt.value !== 'resume') setIsDefault(false);
                            }}
                            className={`h-10 text-xs font-semibold rounded-lg border text-center transition-all cursor-pointer active:scale-95 duration-100
                              ${type === opt.value
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
                              }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Default Resume Toggle */}
                    {type === 'resume' && (
                      <label className="flex items-center gap-2.5 p-3.5 bg-white border border-zinc-150 rounded-xl cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isDefault}
                          onChange={(e) => setIsDefault(e.target.checked)}
                          className="h-4.5 w-4.5 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div>
                          <p className="text-xs font-bold text-zinc-800">Set as default Resume</p>
                          <p className="text-[10px] text-zinc-400 font-medium mt-0.5">Unsets all other resumes</p>
                        </div>
                      </label>
                    )}

                    {/* Linked Job Application */}
                    <div className="space-y-1.5" ref={appContainerRef}>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        Linked To (Optional)
                      </label>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setIsAppDropdownOpen(!isAppDropdownOpen)}
                          className="w-full h-10 px-3 border border-zinc-200 rounded-lg text-sm bg-white flex items-center justify-between text-zinc-700"
                        >
                          {selectedApp ? (
                            <div className="flex items-center gap-2">
                              <CompanyAvatar name={selectedApp.companyName} logoUrl={selectedApp.logoUrl} size="sm" />
                              <span className="font-bold text-zinc-800 text-xs text-left truncate">
                                {selectedApp.companyName} <span className="text-zinc-400 font-normal">({selectedApp.role})</span>
                              </span>
                            </div>
                          ) : (
                            <span className="text-zinc-400 text-xs font-medium">Select a job application...</span>
                          )}
                          <ChevronDown className="w-4 h-4 text-zinc-400" />
                        </button>

                        {isAppDropdownOpen && (
                          <div className="absolute left-0 right-0 mt-1.5 z-20 bg-white border border-zinc-150 rounded-lg shadow-lg max-h-52 overflow-y-auto py-1">
                            <div className="px-2 py-1.5 border-b border-zinc-100 sticky top-0 bg-white">
                              <input
                                type="text"
                                placeholder="Search applications..."
                                value={appSearch}
                                onChange={(e) => setAppSearch(e.target.value)}
                                className="w-full h-8 px-2.5 border border-zinc-150 rounded-md text-xs placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-50"
                              />
                            </div>
                            
                            <button
                              type="button"
                              onClick={() => {
                                setApplicationId(null);
                                setCompanyId(null);
                                setIsAppDropdownOpen(false);
                              }}
                              className="w-full px-3 py-2 text-xs font-semibold text-zinc-500 hover:bg-zinc-50 transition-colors text-left flex items-center gap-2"
                            >
                              <Building2 className="w-4 h-4" />
                              <span>General / No Linked Application</span>
                            </button>

                            {filteredApps.map((option) => (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => {
                                  setApplicationId(option.id);
                                  setCompanyId(option.companyId || null);
                                  setIsAppDropdownOpen(false);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-zinc-50 transition-colors text-left"
                              >
                                <CompanyAvatar name={option.companyName} logoUrl={option.logoUrl} size="sm" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-zinc-800 truncate">{option.companyName}</p>
                                  <p className="text-[10px] text-zinc-400 font-semibold truncate mt-0.5">{option.role}</p>
                                </div>
                                {applicationId === option.id && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Extra metadata */}
                {mobileStep === 2 && (
                  <div className="space-y-5">
                    {/* Folder Selection */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        Folder
                      </label>
                      <div className="relative">
                        <select
                          value={folder}
                          onChange={(e) => setFolder(e.target.value)}
                          className="w-full h-10 px-3 border border-zinc-200 rounded-lg text-xs font-bold text-zinc-700 bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
                        >
                          <option value="General">General (Root)</option>
                          {foldersList.map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                        <span className="absolute right-3 top-3.5 text-[10px] font-bold text-zinc-400 pointer-events-none uppercase">
                          Choose
                        </span>
                      </div>
                      
                      {/* Create New Folder Inline option */}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Or type a new folder name..."
                          value={folder === 'General' ? '' : folder}
                          onChange={(e) => setFolder(e.target.value || 'General')}
                          className="h-9 px-3 w-full border border-zinc-200 rounded-lg text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-50 transition-all bg-white"
                        />
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        Add Tags
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. resume, google, frontend (Press Enter)"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleAddTag}
                        className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-50 transition-all bg-white"
                      />
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1.5">
                          {tags.map((tag, i) => (
                            <span
                              key={tag}
                              className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-full text-[10px] font-bold text-zinc-600 flex items-center gap-1.5 cursor-pointer transition-colors"
                              onClick={() => handleRemoveTag(i)}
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
                        placeholder="Add a short description about this document..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="p-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-50 transition-all bg-white resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* Step 3: Success Screen */}
                {mobileStep === 3 && (
                  <div className="flex-1 flex flex-col items-center justify-center py-10 space-y-6">
                    <div className="relative">
                      <div className="absolute inset-0 bg-emerald-100 animate-ping rounded-full scale-125 opacity-20" />
                      <CheckCircle2 className="w-16 h-16 text-emerald-600 relative z-10 fill-emerald-50" />
                    </div>

                    <div className="text-center space-y-1.5 max-w-[280px]">
                      <h3 className="text-lg font-bold text-zinc-900">Upload Successful!</h3>
                      <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                        Your document has been stored and linked.
                      </p>
                    </div>

                    {file && (
                      <div className="w-full bg-white border border-zinc-150 rounded-2xl p-4 flex items-center gap-3.5 shadow-sm max-w-xs">
                        <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-zinc-800 truncate">{file.name}</p>
                          <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">{formatSize(file.size)}</p>
                        </div>
                      </div>
                    )}

                    <div className="w-full max-w-xs pt-4">
                      <button
                        onClick={() => {
                          onSuccess?.();
                          resetForm();
                          onClose();
                        }}
                        className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-sm font-bold text-white rounded-lg shadow-sm hover:shadow active:scale-95 transition-all cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}

                {/* Mobile action bar (Steps 1 & 2) */}
                {mobileStep < 3 && (
                  <div className="flex items-center gap-3 pt-6 border-t border-zinc-100 bg-white">
                    {mobileStep === 2 && (
                      <button
                        type="button"
                        onClick={() => setMobileStep(1)}
                        className="flex-1 h-11 border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-700 rounded-lg transition-colors cursor-pointer"
                      >
                        Back
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isLoading || (mobileStep === 1 && !file)}
                      onClick={mobileStep === 1 ? () => setMobileStep(2) : handleSubmit}
                      className="flex-1 h-11 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer active:scale-95 duration-100 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <>
                          <div className="w-4.5 h-4.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : mobileStep === 1 ? (
                        <span>Next</span>
                      ) : (
                        <span>Upload Document</span>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* B. DESKTOP VIEW - TWO COLUMN */
              <form onSubmit={handleSubmit} className="p-6 h-full flex flex-col justify-between">
                <div className="grid grid-cols-12 gap-6 min-h-0 flex-1">
                  
                  {/* Left Column: File Dropzone & File Summary */}
                  <div className="col-span-5 flex flex-col space-y-4">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                      Choose File
                    </label>

                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-150 flex flex-col items-center justify-center flex-1 min-h-[220px] select-none
                        ${isDragging 
                          ? 'border-emerald-600 bg-emerald-50/20 scale-[0.98]' 
                          : file 
                          ? 'border-emerald-500 bg-emerald-50/10' 
                          : 'border-zinc-200 hover:border-emerald-600 bg-white hover:bg-zinc-50/50'
                        }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        onChange={handleFileSelect}
                      />
                      
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 shadow-sm transition-transform duration-200
                        ${file ? 'bg-emerald-100 text-emerald-600 scale-105' : 'bg-zinc-50 text-zinc-400 group-hover:scale-105'}`}>
                        {file ? <Check className="w-6 h-6 stroke-[2.5]" /> : <Upload className="w-5 h-5 text-zinc-400" />}
                      </div>

                      {file ? (
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-zinc-800 max-w-[200px] truncate mx-auto leading-normal">{file.name}</p>
                          <p className="text-[10px] text-zinc-400 font-bold tracking-tight">{formatSize(file.size)}</p>
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-w-[180px]">
                          <p className="text-xs font-bold text-zinc-700">Drag & drop your file here</p>
                          <p className="text-[10px] text-zinc-400 font-semibold">or <span className="text-emerald-600 hover:underline">Choose File</span></p>
                          <p className="text-[9px] text-zinc-400 leading-normal pt-1.5 border-t border-zinc-100 mt-2">PDF, Word, PPTX, Images or Text (Max 10MB)</p>
                        </div>
                      )}
                    </div>

                    {/* File Destination Path */}
                    {file && (
                      <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 flex items-center gap-2">
                        <FolderOpen className="w-4 h-4 text-zinc-400 shrink-0" />
                        <span className="text-[10px] font-bold text-zinc-500 truncate">
                          File will be uploaded to: <span className="text-zinc-800 font-extrabold">{folder}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Metadata Details */}
                  <div className="col-span-7 space-y-4 overflow-y-auto pr-1">
                    <h3 className="text-xs font-bold text-zinc-800 border-b border-zinc-100 pb-1">
                      Document Details
                    </h3>

                    {/* Document Type select */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        Document Type *
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {FILE_TYPE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setType(opt.value as 'resume' | 'cover_letter' | 'other');
                              if (opt.value !== 'resume') setIsDefault(false);
                            }}
                            className={`h-9 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer active:scale-95 duration-100
                              ${type === opt.value
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
                              }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Default Toggle for Resumes */}
                    {type === 'resume' && (
                      <label className="flex items-center gap-2.5 p-3 bg-zinc-50 border border-zinc-200 rounded-xl cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isDefault}
                          onChange={(e) => setIsDefault(e.target.checked)}
                          className="h-4.5 w-4.5 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div>
                          <p className="text-xs font-bold text-zinc-800">Set as default Resume</p>
                          <p className="text-[10px] text-zinc-400 font-medium">Unsets previous default resume for applications.</p>
                        </div>
                      </label>
                    )}

                    {/* Linked Application Combobox */}
                    <div className="space-y-1.5" ref={appContainerRef}>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        Linked To (Optional)
                      </label>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setIsAppDropdownOpen(!isAppDropdownOpen)}
                          className="w-full h-10 px-3 border border-zinc-200 rounded-lg text-sm bg-white flex items-center justify-between text-zinc-700 hover:border-zinc-300 transition-colors"
                        >
                          {selectedApp ? (
                            <div className="flex items-center gap-2">
                              <CompanyAvatar name={selectedApp.companyName} logoUrl={selectedApp.logoUrl} size="sm" />
                              <span className="font-bold text-zinc-800 text-xs">
                                {selectedApp.companyName} <span className="text-zinc-400 font-normal">({selectedApp.role})</span>
                              </span>
                            </div>
                          ) : (
                            <span className="text-zinc-400 text-xs font-medium">Search company or select...</span>
                          )}
                          <ChevronDown className="w-4 h-4 text-zinc-400" />
                        </button>

                        {isAppDropdownOpen && (
                          <div className="absolute left-0 right-0 mt-1.5 z-20 bg-white border border-zinc-150 rounded-lg shadow-lg max-h-52 overflow-y-auto py-1">
                            <div className="px-2 py-1.5 border-b border-zinc-100 sticky top-0 bg-white">
                              <input
                                type="text"
                                placeholder="Search applications..."
                                value={appSearch}
                                onChange={(e) => setAppSearch(e.target.value)}
                                className="w-full h-8 px-2.5 border border-zinc-150 rounded-md text-xs placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-50"
                              />
                            </div>
                            
                            <button
                              type="button"
                              onClick={() => {
                                setApplicationId(null);
                                setCompanyId(null);
                                setIsAppDropdownOpen(false);
                              }}
                              className="w-full px-3 py-2 text-xs font-semibold text-zinc-500 hover:bg-zinc-50 transition-colors text-left flex items-center gap-2"
                            >
                              <Building2 className="w-4 h-4" />
                              <span>General / No Linked Application</span>
                            </button>

                            {filteredApps.map((option) => (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => {
                                  setApplicationId(option.id);
                                  setCompanyId(option.companyId || null);
                                  setIsAppDropdownOpen(false);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-zinc-50 transition-colors text-left"
                              >
                                <CompanyAvatar name={option.companyName} logoUrl={option.logoUrl} size="sm" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-zinc-800 truncate">{option.companyName}</p>
                                  <p className="text-[10px] text-zinc-400 font-semibold truncate mt-0.5">{option.role}</p>
                                </div>
                                {applicationId === option.id && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Folder & Add Tags Selection */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                          Folder
                        </label>
                        <select
                          value={folder}
                          onChange={(e) => setFolder(e.target.value)}
                          className="w-full h-10 px-3 border border-zinc-200 rounded-lg text-xs font-bold text-zinc-700 bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
                        >
                          <option value="General">General (Root)</option>
                          {foldersList.map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Or create folder..."
                          value={folder === 'General' ? '' : folder}
                          onChange={(e) => setFolder(e.target.value || 'General')}
                          className="h-8.5 px-3 w-full border border-zinc-200 rounded-lg text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 mt-2 bg-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                          Add Tags
                        </label>
                        <input
                          type="text"
                          placeholder="Press Enter to add"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={handleAddTag}
                          className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 bg-white"
                        />
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1 max-h-16 overflow-y-auto">
                            {tags.map((tag, i) => (
                              <span
                                key={tag}
                                className="px-2 py-0.5 bg-zinc-150 border border-zinc-200 rounded-full text-[9px] font-bold text-zinc-600 flex items-center gap-1 cursor-pointer transition-colors hover:bg-zinc-200"
                                onClick={() => handleRemoveTag(i)}
                              >
                                {tag}
                                <X className="w-2 h-2 text-zinc-400 hover:text-zinc-600" />
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Description */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Add a brief description..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="p-3 w-full border border-zinc-200 rounded-lg text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all bg-white resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex justify-end gap-2.5 pt-4 border-t border-zinc-100 bg-white shrink-0 mt-6">
                  <button
                    type="button"
                    onClick={() => { resetForm(); onClose(); }}
                    className="px-4 py-2 border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-700 rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading || !file}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer active:scale-95 duration-100 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
                        <span>Upload</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </framerMotion.div>
      </div>
    </FramerAnimatePresence>
  );
}
