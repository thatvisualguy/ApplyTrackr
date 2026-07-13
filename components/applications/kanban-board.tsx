'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  MoreVertical,
  ExternalLink,
  Edit2,
  Trash2,
  Calendar
} from 'lucide-react';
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

type ApplicationStatus = 'applied' | 'interview' | 'offer' | 'rejected' | 'accepted';
type KanbanColumnId = 'applied' | 'interview' | 'offer' | 'rejected';

interface KanbanBoardProps {
  applications: Application[];
  onEdit: (app: Application) => void;
  onDelete: (app: Application) => void;
  onAddClick: (status: 'applied' | 'interview' | 'offer' | 'rejected') => void;
  isLoading: boolean;
  onRefresh: () => void;
}

const COLUMNS: {
  id: KanbanColumnId;
  label: string;
  bgStyle: string;
  borderStyle: string;
  badgeStyle: string;
  titleColor: string;
  cardBorder: string;
}[] = [
    {
      id: 'applied',
      label: 'Applied',
      bgStyle: 'bg-zinc-200/25 border-zinc-300',
      borderStyle: 'border-zinc-300',
      badgeStyle: 'bg-zinc-200/80 text-zinc-700 border-zinc-300/30',
      titleColor: 'text-zinc-800',
      cardBorder: 'hover:border-zinc-300'
    },
    {
      id: 'interview',
      label: 'Interview',
      bgStyle: 'bg-blue-200/25 border-blue-300',
      borderStyle: 'border-blue-200/40',
      badgeStyle: 'bg-blue-100/70 text-blue-700 border-blue-200/30',
      titleColor: 'text-blue-800',
      cardBorder: 'hover:border-blue-300'
    },
    {
      id: 'offer',
      label: 'Offer',
      bgStyle: 'bg-emerald-200/25 border-emerald-300',
      borderStyle: 'border-emerald-200/40',
      badgeStyle: 'bg-emerald-100/70 text-emerald-700 border-emerald-200/30',
      titleColor: 'text-emerald-800',
      cardBorder: 'hover:border-emerald-300'
    },
    {
      id: 'rejected',
      label: 'Rejected',
      bgStyle: 'bg-rose-200/25 border-rose-300',
      borderStyle: 'border-rose-200/40',
      badgeStyle: 'bg-rose-100/70 text-rose-700 border-rose-200/30',
      titleColor: 'text-rose-800',
      cardBorder: 'hover:border-rose-300'
    }
  ];

function getColumnStatus(status: ApplicationStatus): KanbanColumnId {
  if (status === 'accepted') return 'offer';
  return status;
}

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

export default function KanbanBoard({
  applications,
  onEdit,
  onDelete,
  onAddClick,
  isLoading,
  onRefresh,
}: KanbanBoardProps) {
  const [prevApps, setPrevApps] = useState<Application[]>(applications);
  const [localApps, setLocalApps] = useState<Application[]>(applications);
  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Sync with prop when parent updates (during render)
  if (applications !== prevApps) {
    setPrevApps(applications);
    setLocalApps(applications);
  }

  // Click outside to close card menus
  useEffect(() => {
    if (!activeMenuId) return;
    const handleOutsideClick = () => setActiveMenuId(null);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [activeMenuId]);

  // Drag Handlers
  const handleDragStart = (e: React.DragEvent, appId: string) => {
    setDraggedAppId(appId);
    e.dataTransfer.setData('text/plain', appId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = async () => {
    if (!draggedAppId) return;
    setDraggedAppId(null);

    // Find the moved app's current position/status in local state
    const finalApp = localApps.find(a => a.id === draggedAppId);
    if (!finalApp) {
      setLocalApps(applications); // Rollback
      return;
    }

    const newStatus = finalApp.status;
    const finalCol = getColumnStatus(newStatus);

    // Original state
    const originalApp = applications.find(a => a.id === draggedAppId);
    const originalCol = originalApp ? getColumnStatus(originalApp.status) : 'applied';

    // Build lists of final ordered IDs for affected columns
    const destColApps = localApps.filter(a => getColumnStatus(a.status) === finalCol);
    const orderedIds = destColApps.map(a => a.id);

    let sourceOrderedIds: string[] | undefined = undefined;
    if (originalCol !== finalCol) {
      const srcColApps = localApps.filter(a => getColumnStatus(a.status) === originalCol);
      sourceOrderedIds = srcColApps.map(a => a.id);
    }

    try {
      const res = await fetch('/api/applications/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: draggedAppId,
          newStatus,
          orderedIds,
          sourceOrderedIds,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to save card position.');
      }

      onRefresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred';
      alert(msg);
      // Rollback on failure
      setLocalApps(applications);
    }
  };

  const handleDragOverCard = (e: React.DragEvent, targetApp: Application) => {
    e.preventDefault();
    if (!draggedAppId || draggedAppId === targetApp.id) return;

    const draggedApp = localApps.find(a => a.id === draggedAppId);
    if (!draggedApp) return;

    const targetColId = getColumnStatus(targetApp.status);
    const sourceColId = getColumnStatus(draggedApp.status);

    setLocalApps(prev => {
      // Filter out the dragged app
      const updated = prev.filter(a => a.id !== draggedAppId);

      // Find where target card currently sits
      const targetIdx = updated.findIndex(a => a.id === targetApp.id);
      if (targetIdx === -1) return prev;

      // Update status if dragging across columns
      let newStatus: ApplicationStatus = draggedApp.status;
      if (sourceColId !== targetColId) {
        // If entering the Offer column, default to 'offer' unless we hover over 'accepted'
        if (targetColId === 'offer') {
          newStatus = targetApp.status === 'accepted' ? 'accepted' : 'offer';
        } else {
          newStatus = targetColId;
        }
      }

      const updatedDraggedApp = { ...draggedApp, status: newStatus };
      updated.splice(targetIdx, 0, updatedDraggedApp);
      return updated;
    });
  };

  const handleDragOverColumn = (e: React.DragEvent, colId: KanbanColumnId) => {
    e.preventDefault();
    if (!draggedAppId) return;

    const draggedApp = localApps.find(a => a.id === draggedAppId);
    if (!draggedApp) return;

    const sourceColId = getColumnStatus(draggedApp.status);
    if (sourceColId === colId) return; // Managed by card dragover

    const columnApps = localApps.filter(a => getColumnStatus(a.status) === colId);
    if (columnApps.length === 0) {
      setLocalApps(prev => {
        const updated = prev.filter(a => a.id !== draggedAppId);
        const newStatus = (colId === 'offer' ? 'offer' : colId) as ApplicationStatus;
        const updatedDraggedApp = { ...draggedApp, status: newStatus };
        updated.push(updatedDraggedApp);
        return updated;
      });
    }
  };

  if (isLoading && localApps.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {COLUMNS.map((col) => (
          <div key={col.id} className="flex flex-col gap-4">
            {/* Header Skeleton */}
            <div className="h-10 bg-zinc-100 border border-zinc-200/50 rounded-xl flex items-center px-4 justify-between animate-pulse">
              <div className="h-4 bg-zinc-200 w-16 rounded"></div>
              <div className="h-4 bg-zinc-200 w-6 rounded-full"></div>
            </div>
            {/* Cards Skeleton */}
            {Array.from({ length: 2 }).map((_, idx) => (
              <div key={idx} className="h-28 bg-white border border-zinc-150 rounded-2xl p-4 space-y-3 animate-pulse shadow-sm">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-zinc-150"></div>
                  <div className="space-y-2 flex-1">
                    <div className="h-3.5 bg-zinc-150 rounded w-[60%]"></div>
                    <div className="h-3 bg-zinc-150 rounded w-[40%]"></div>
                  </div>
                </div>
                <div className="h-3 bg-zinc-150 rounded w-[30%]"></div>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col md:grid md:grid-cols-2 lg:grid-cols-4 gap-6 select-none items-start w-full">
      {COLUMNS.map((col) => {
        const colApps = localApps.filter(app => getColumnStatus(app.status) === col.id);
        // Sort items by boardOrder ascending
        colApps.sort((a, b) => a.boardOrder - b.boardOrder);

        return (
          <div
            key={col.id}
            onDragOver={(e) => handleDragOverColumn(e, col.id)}
            className={`flex flex-col w-full min-h-[400px] lg:min-h-[600px] border border-dashed rounded-2xl p-4 ${col.bgStyle} transition-colors`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between pb-3.5 mb-4 select-none shrink-0">
              <div className="flex items-center gap-2">
                <h3 className={`text-sm font-bold tracking-tight ${col.titleColor}`}>{col.label}</h3>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${col.badgeStyle}`}>
                  {colApps.length}
                </span>
              </div>
              <button
                onClick={() => onAddClick(col.id)}
                className={`text-xs font-bold ${col.titleColor} hover:opacity-80 transition-colors flex items-center gap-1 cursor-pointer hover:underline`}
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            {/* Cards List Area */}
            <div className="flex-1 flex flex-col gap-3 min-h-[150px]">
              <AnimatePresence mode="popLayout">
                {colApps.map((app) => {
                  const isAccepted = app.status === 'accepted';

                  return (
                    <div
                      key={app.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, app.id)}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) => handleDragOverCard(e, app)}
                      onDoubleClick={() => onEdit(app)}
                      className="relative shrink-0 select-none cursor-grab active:cursor-grabbing w-full"
                    >
                      <motion.div
                        layout
                        layoutId={app.id}
                        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                        className={`bg-white border border-zinc-150 p-4 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.01)] ${col.cardBorder} hover:shadow-[0_8px_20px_rgba(0,0,0,0.03)] transition-all duration-150 group`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          {/* Left: Avatar + Title & Role */}
                          <div className="flex items-center gap-3 min-w-0">
                            <CompanyAvatar name={app.companyName} logoUrl={app.logoUrl} size="sm" />
                            <div className="min-w-0">
                              <h4 className="text-sm font-semibold text-zinc-900 truncate leading-snug group-hover:text-emerald-700 transition-colors">
                                {app.companyName}
                              </h4>
                              <p className="text-xs text-zinc-500 font-medium truncate mt-0.5 leading-snug">
                                {app.role}
                              </p>
                            </div>
                          </div>

                          {/* Right: Menu Option Button */}
                          <div className="relative shrink-0 select-none">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId(activeMenuId === app.id ? null : app.id);
                              }}
                              className="p-1 hover:bg-zinc-100 rounded-lg text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {/* Dropdown Options */}
                            {activeMenuId === app.id && (
                              <div className="absolute right-0 mt-1.5 w-28 bg-white border border-zinc-150 rounded-xl shadow-lg py-1 z-30 text-left">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenuId(null);
                                    onEdit(app);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-zinc-400" />
                                  Edit
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenuId(null);
                                    onDelete(app);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Card Details Footer */}
                        <div className="flex items-center justify-between mt-3.5 pt-3 border-t border-zinc-100 select-none">
                          <div className="flex items-center gap-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                            <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                            <span>{formatDate(app.appliedDate)}</span>
                          </div>

                          {/* Special Accepted Status Indicator */}
                          {isAccepted && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-teal-50 text-teal-700 border border-teal-200/50">
                              Accepted
                            </span>
                          )}

                          {app.jobUrl && (
                            <a
                              href={app.jobUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="p-1 text-zinc-300 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                              title="View Job Link"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </motion.div>
                    </div>
                  );
                })}
              </AnimatePresence>

              {/* Empty Column State */}
              {colApps.length === 0 && (
                <div
                  onClick={() => onAddClick(col.id)}
                  className="flex-1 min-h-[100px] border border-dashed border-zinc-200 rounded-2xl flex flex-col items-center justify-center p-4 hover:border-zinc-300/80 hover:bg-zinc-50/40 transition-all cursor-pointer text-zinc-400 hover:text-zinc-500"
                >
                  <Plus className="w-5 h-5 stroke-[1.5]" />
                  <span className="text-[11px] font-bold tracking-tight mt-1.5">No Cards</span>
                </div>
              )}
            </div>

            {/* Column Footer */}
            {colApps.length > 0 && (
              <button
                onClick={() => onAddClick(col.id)}
                className="mt-4 w-full py-2 border border-dashed border-zinc-200/40 hover:border-zinc-300/60 rounded-xl hover:bg-white text-xs font-semibold text-zinc-500 hover:text-emerald-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 text-emerald-600" />
                Add another card
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

