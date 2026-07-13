'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Plus, Trash2, Bell, Briefcase } from 'lucide-react';
import { useRouter } from 'next/navigation';
import CompanyCombobox from '@/components/companies/company-combobox';

import { EventItem } from './types';

interface ApplicationOption {
  id: string;
  companyName: string;
  role: string;
  status: string;
  companyId: string | null;
}

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  selectedDate?: string; // YYYY-MM-DD format
  event?: EventItem;
}

const TABS = [
  { id: 'event', label: 'Event', type: 'personal' as const },
  { id: 'interview', label: 'Interview', type: 'interview' as const },
  { id: 'follow-up', label: 'Follow-up', type: 'follow_up' as const },
  { id: 'deadline', label: 'Deadline', type: 'deadline' as const },
  { id: 'other', label: 'Other', type: 'networking' as const },
];

const TYPE_OPTIONS = [
  { value: 'personal', label: 'Personal' },
  { value: 'interview', label: 'Interview' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'networking', label: 'Networking' },
];

const INTERVIEW_TYPES = [
  { value: 'Google Meet', label: 'Google Meet' },
  { value: 'Zoom', label: 'Zoom' },
  { value: 'Phone Call', label: 'Phone Call' },
  { value: 'In Person', label: 'In Person' },
  { value: 'Other', label: 'Other' },
];

const FOLLOW_UP_METHODS = [
  { value: 'Email', label: 'Email' },
  { value: 'LinkedIn Message', label: 'LinkedIn Message' },
  { value: 'Phone Call', label: 'Phone Call' },
  { value: 'Other', label: 'Other' },
];

const REMINDER_OPTIONS = [
  { value: 10, label: '10 minutes before' },
  { value: 30, label: '30 minutes before' },
  { value: 60, label: '1 hour before' },
  { value: 120, label: '2 hours before' },
  { value: 1440, label: '1 day before' },
  { value: 10080, label: '1 week before' },
];

function formatDate(dateStr: string | Date) {
  const d = new Date(dateStr);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTime(dateStr: string | Date) {
  const d = new Date(dateStr);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export default function EventModal({
  isOpen,
  onClose,
  onSuccess,
  selectedDate,
  event,
}: EventModalProps) {
  const router = useRouter();
  const isEdit = !!event;

  // Tabs & Type
  const [activeTab, setActiveTab] = useState('event');
  const [type, setType] = useState<'interview' | 'follow_up' | 'deadline' | 'networking' | 'personal'>('personal');

  // Form Fields
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [location, setLocation] = useState('');
  const [allDay, setAllDay] = useState(false);

  // Date and Time inputs
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('10:00');

  // Adaptive Details
  const [interviewType, setInterviewType] = useState('Google Meet');
  const [followUpMethod, setFollowUpMethod] = useState('Email');
  const [notes, setNotes] = useState('');

  // Reminders
  const [reminders, setReminders] = useState<number[]>([]);

  // Applications list for linking
  const [applicationsList, setApplicationsList] = useState<ApplicationOption[]>([]);
  const [isLoadingApps, setIsLoadingApps] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Load initial values
  useEffect(() => {
    const timer = setTimeout(() => {
      if (event) {
        setTitle(event.title);
        setType(event.type);
        setCompanyId(event.companyId || null);
        setCompanyName(event.companyName || '');
        setApplicationId(event.applicationId || null);
        setLocation(event.location || '');
        setAllDay(event.allDay);
        
        const start = new Date(event.startAt);
        setStartDate(formatDate(start));
        setStartTime(formatTime(start));

        if (event.endAt) {
          const end = new Date(event.endAt);
          setEndDate(formatDate(end));
          setEndTime(formatTime(end));
        } else {
          setEndDate(formatDate(start));
          setEndTime(formatTime(new Date(start.getTime() + 60 * 60 * 1000)));
        }

        setInterviewType(event.interviewType || 'Google Meet');
        setFollowUpMethod(event.followUpMethod || 'Email');
        setNotes(event.notes || '');
        setReminders(event.reminders || []);

        // Determine active tab based on type
        const tab = TABS.find((t) => t.type === event.type);
        if (tab) {
          setActiveTab(tab.id);
        } else {
          setActiveTab('other');
        }
      } else {
        // Default creation state
        setTitle('');
        setType('personal');
        setCompanyName('');
        setCompanyId(null);
        setApplicationId(null);
        setLocation('');
        setAllDay(false);
        
        const defaultDate = selectedDate || formatDate(new Date());
        setStartDate(defaultDate);
        setEndDate(defaultDate);

        // Next hour start
        const now = new Date();
        const currentHours = now.getHours();
        const defStartHour = String((currentHours + 1) % 24).padStart(2, '0');
        const defEndHour = String((currentHours + 2) % 24).padStart(2, '0');
        
        setStartTime(`${defStartHour}:00`);
        setEndTime(`${defEndHour}:00`);

        setInterviewType('Google Meet');
        setFollowUpMethod('Email');
        setNotes('');
        setReminders([30]); // Default 30 min reminder
        setActiveTab('event');
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [event, selectedDate, isOpen]);

  // Load user applications for dropdown link
  useEffect(() => {
    if (!isOpen) return;

    async function fetchApps() {
      setIsLoadingApps(true);
      try {
        const res = await fetch('/api/applications?limit=100');
        const data = await res.json();
        if (res.ok && data.applications) {
          setApplicationsList(data.applications);
        }
      } catch (err) {
        console.error('Failed to fetch applications', err);
      } finally {
        setIsLoadingApps(false);
      }
    }

    fetchApps();
  }, [isOpen]);

  // Handle Tab Switch
  const handleTabChange = (tabId: string, tabType: typeof type) => {
    setActiveTab(tabId);
    setType(tabType);

    // Sync titles if default and empty
    if (!title.trim()) {
      if (tabId === 'interview') {
        setTitle('Interview');
      } else if (tabId === 'follow-up') {
        setTitle('Follow-up');
      } else if (tabId === 'deadline') {
        setTitle('Application Deadline');
      }
    }
  };

  // Handle linking to application
  const handleLinkApplication = (appId: string) => {
    if (!appId) {
      setApplicationId(null);
      return;
    }

    const app = applicationsList.find((a) => a.id === appId);
    if (app) {
      setApplicationId(app.id);
      setCompanyId(app.companyId);
      setCompanyName(app.companyName);
      
      // Auto-set event title if not customized
      if (!title.trim() || title === 'Interview' || title === 'Follow-up' || title === 'Application Deadline') {
        if (activeTab === 'interview') {
          setTitle(`${app.companyName} Interview`);
        } else if (activeTab === 'follow-up') {
          setTitle(`${app.companyName} Follow-up`);
        } else if (activeTab === 'deadline') {
          setTitle(`${app.companyName} Deadline`);
        } else {
          setTitle(`${app.role} at ${app.companyName}`);
        }
      }
    }
  };

  const addReminder = () => {
    if (reminders.length < 5) {
      setReminders([...reminders, 30]);
    }
  };

  const updateReminder = (index: number, val: number) => {
    const updated = [...reminders];
    updated[index] = val;
    setReminders(updated);
  };

  const removeReminder = (index: number) => {
    setReminders(reminders.filter((_, i) => i !== index));
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Event title is required.');
      return;
    }
    if (!startDate) {
      setFormError('Start date is required.');
      return;
    }

    // Combine Date + Time
    const startIso = allDay 
      ? new Date(`${startDate}T00:00:00`).toISOString()
      : new Date(`${startDate}T${startTime}`).toISOString();

    let endIso = null;
    if (!allDay) {
      if (!endDate) {
        setFormError('End date is required for timed events.');
        return;
      }
      const startDateTime = new Date(`${startDate}T${startTime}`);
      const endDateTime = new Date(`${endDate}T${endTime}`);
      
      if (endDateTime <= startDateTime) {
        setFormError('End date/time must be after start date/time.');
        return;
      }
      endIso = endDateTime.toISOString();
    } else {
      endIso = new Date(`${startDate}T23:59:59`).toISOString();
    }

    setIsLoading(true);

    try {
      const response = await fetch(
        isEdit ? `/api/events/${event.id}` : '/api/events',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            applicationId,
            companyId,
            title: title.trim(),
            type,
            startAt: startIso,
            endAt: endIso,
            allDay,
            location: location.trim() || null,
            interviewType: type === 'interview' ? interviewType : null,
            followUpMethod: type === 'follow_up' ? followUpMethod : null,
            notes: notes.trim() || null,
            reminders,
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
      const message = err instanceof Error ? err.message : 'An error occurred while saving the event.';
      setIsLoading(false);
      setFormError(message);
    }
  };

  const handleDelete = async () => {
    if (!event) return;
    if (!confirm('Are you sure you want to delete this event?')) return;
    setIsLoading(true);

    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Failed to delete event.');
      }

      setIsLoading(false);
      onClose();
      if (onSuccess) onSuccess();
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred while deleting the event.';
      setIsLoading(false);
      setFormError(message);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop (Refractive frosted blur) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-zinc-950/40 backdrop-blur-xs"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: 'spring', stiffness: 260, damping: 25 }}
          className="relative bg-white border border-zinc-200 rounded-2xl shadow-xl w-full max-w-4xl overflow-hidden z-10 flex flex-col max-h-[90dvh]"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-950">
              {isEdit ? 'Edit Event' : 'Add Event'}
            </h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-zinc-50 rounded-lg text-zinc-400 hover:text-zinc-700 transition-colors"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>

          {/* Type Tab Selector */}
          <div className="px-6 py-2 bg-zinc-50 border-b border-zinc-100 flex gap-1 overflow-x-auto select-none">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id, tab.type)}
                  className={`relative px-4 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    isActive ? 'text-emerald-700 bg-white shadow-sm' : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
            {formError && (
              <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl font-semibold">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column (Main Info) */}
              <div className="space-y-4 lg:col-span-1">
                {/* Event Title */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-500">Event Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Interview with Google"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                  />
                </div>

                {/* Event Type Dropdown */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-500">Event Type *</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as typeof type)}
                    className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                  >
                    {TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Optional Company Link */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-500">Company (Optional)</label>
                  <CompanyCombobox
                    value={companyName}
                    companyId={companyId}
                    onChange={({ name, companyId: id }) => {
                      setCompanyName(name);
                      setCompanyId(id);
                    }}
                  />
                </div>

                {/* Link to Job Application */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-500 flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Link to Job Application</span>
                  </label>
                  <select
                    disabled={isLoadingApps}
                    value={applicationId || ''}
                    onChange={(e) => handleLinkApplication(e.target.value)}
                    className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
                  >
                    <option value="">-- No link --</option>
                    {applicationsList.map((app) => (
                      <option key={app.id} value={app.id}>
                        {app.role} at {app.companyName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Location / Link */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-500">Location or Meeting Link</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. Google Meet, Zoom, office address"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="h-10 pl-9 pr-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                    />
                    <MapPin className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Middle Column (Dates & Adaptive inputs) */}
              <div className="space-y-4 lg:col-span-1 border-t lg:border-t-0 lg:border-x border-zinc-100 lg:px-6 pt-4 lg:pt-0">
                {/* All Day Toggle */}
                <div className="flex items-center justify-between py-2 border-b border-zinc-50">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-zinc-800">All Day Event</span>
                    <span className="text-[10px] text-zinc-400 mt-0.5">This event spans the entire day</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAllDay(!allDay)}
                    className={`w-10 h-6 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                      allDay ? 'bg-emerald-600 justify-end' : 'bg-zinc-200 justify-start'
                    }`}
                  >
                    <motion.div layout className="w-5 h-5 rounded-full bg-white shadow-md" />
                  </button>
                </div>

                {/* Start Date & Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-zinc-500">Start Date *</label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                    />
                  </div>
                  {!allDay && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-zinc-500">Start Time *</label>
                      <input
                        type="time"
                        required
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                      />
                    </div>
                  )}
                </div>

                {/* End Date & Time */}
                {!allDay && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-zinc-500">End Date *</label>
                      <input
                        type="date"
                        required
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-zinc-500">End Time *</label>
                      <input
                        type="time"
                        required
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                      />
                    </div>
                  </div>
                )}

                {/* Adaptive: Interview Type */}
                {type === 'interview' && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-zinc-500">Interview Format</label>
                    <select
                      value={interviewType}
                      onChange={(e) => setInterviewType(e.target.value)}
                      className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                    >
                      {INTERVIEW_TYPES.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Adaptive: Follow-up Method */}
                {type === 'follow_up' && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-zinc-500">Follow-up Method</label>
                    <select
                      value={followUpMethod}
                      onChange={(e) => setFollowUpMethod(e.target.value)}
                      className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                    >
                      {FOLLOW_UP_METHODS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Right Column (Notes & Reminders) */}
              <div className="space-y-4 lg:col-span-1 pt-4 lg:pt-0">
                {/* Notes */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-500">Notes / Agenda</label>
                  <textarea
                    placeholder="Add details, agendas, preparation steps, or questions to ask..."
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="p-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all resize-none"
                  />
                </div>

                {/* Reminders section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-zinc-500 flex items-center gap-1">
                      <Bell className="w-3.5 h-3.5" />
                      <span>Reminders</span>
                    </label>
                    {reminders.length < 5 && (
                      <button
                        type="button"
                        onClick={addReminder}
                        className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 transition-colors flex items-center gap-0.5 cursor-pointer active:scale-95 duration-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add reminder</span>
                      </button>
                    )}
                  </div>

                  {reminders.length === 0 ? (
                    <div className="text-[10px] text-zinc-400 bg-zinc-50 border border-dashed border-zinc-150 rounded-xl p-3 text-center">
                      No reminders set for this event.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {reminders.map((minutes, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <select
                            value={minutes}
                            onChange={(e) => updateReminder(idx, parseInt(e.target.value))}
                            className="h-9 px-2 flex-1 border border-zinc-200 rounded-lg text-xs text-zinc-950 bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all"
                          >
                            {REMINDER_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => removeReminder(idx)}
                            className="p-2 border border-zinc-100 hover:border-zinc-250 bg-zinc-50 hover:bg-zinc-100 rounded-lg text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer active:scale-95 duration-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </form>

          {/* Footer Actions */}
          <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex justify-between gap-3 select-none">
            <div>
              {isEdit && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isLoading}
                  className="px-4 py-2 border border-rose-200 hover:border-rose-300 hover:bg-rose-50 text-xs font-bold text-rose-700 rounded-lg transition-all cursor-pointer disabled:opacity-50 active:scale-95 duration-100"
                >
                  Delete Event
                </button>
              )}
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 border border-zinc-200 hover:bg-zinc-100 text-xs font-bold text-zinc-600 rounded-lg transition-all cursor-pointer disabled:opacity-50 active:scale-95 duration-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isLoading}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-50 active:scale-95 duration-100 flex items-center gap-1.5"
              >
                {isLoading ? 'Saving...' : 'Save Event'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
