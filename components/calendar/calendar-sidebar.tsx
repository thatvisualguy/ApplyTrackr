'use client';

import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react';

import { EventItem } from './types';


interface CalendarSidebarProps {
  currentMonth: number; // 0-indexed
  currentYear: number;
  onMonthChange: (month: number, year: number) => void;
  selectedDate: string; // YYYY-MM-DD
  onDateSelect: (dateStr: string) => void;
  visibleTypes: Record<string, boolean>;
  onToggleType: (type: string) => void;
  events: EventItem[];
  onEventClick: (event: EventItem) => void;
}

const CATEGORIES = [
  { id: 'interview', label: 'Interviews', color: 'bg-blue-600 border-blue-600', dot: 'bg-blue-500' },
  { id: 'follow_up', label: 'Follow-ups', color: 'bg-emerald-600 border-emerald-600', dot: 'bg-emerald-500' },
  { id: 'deadline', label: 'Deadlines', color: 'bg-rose-600 border-rose-600', dot: 'bg-rose-500' },
  { id: 'networking', label: 'Networking', color: 'bg-amber-500 border-amber-500', dot: 'bg-amber-500' },
  { id: 'personal', label: 'Personal', color: 'bg-purple-500 border-purple-500', dot: 'bg-purple-500' },
];

export default function CalendarSidebar({
  currentMonth,
  currentYear,
  onMonthChange,
  selectedDate,
  onDateSelect,
  visibleTypes,
  onToggleType,
  events,
  onEventClick,
}: CalendarSidebarProps) {
  // Navigation for mini calendar
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      onMonthChange(11, currentYear - 1);
    } else {
      onMonthChange(currentMonth - 1, currentYear);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      onMonthChange(0, currentYear + 1);
    } else {
      onMonthChange(currentMonth + 1, currentYear);
    }
  };

  // Generate mini calendar days
  const miniCalDays = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevTotalDays = new Date(currentYear, currentMonth, 0).getDate();

    const days = [];
    
    // Previous month padding days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const day = prevTotalDays - i;
      const month = currentMonth === 0 ? 11 : currentMonth - 1;
      const year = currentMonth === 0 ? currentYear - 1 : currentYear;
      days.push({ day, month, year, isCurrentMonth: false });
    }

    // Current month days
    for (let i = 1; i <= totalDays; i++) {
      days.push({ day: i, month: currentMonth, year: currentYear, isCurrentMonth: true });
    }

    // Next month padding days
    const remainingSlots = 42 - days.length; // 6 rows * 7 days = 42
    for (let i = 1; i <= remainingSlots; i++) {
      const month = currentMonth === 11 ? 0 : currentMonth + 1;
      const year = currentMonth === 11 ? currentYear + 1 : currentYear;
      days.push({ day: i, month, year, isCurrentMonth: false });
    }

    return days;
  }, [currentMonth, currentYear]);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  // Filter and group upcoming events (Next 7 days)
  const upcomingEventsGrouped = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDaysLater = new Date(today);
    sevenDaysLater.setDate(today.getDate() + 7);
    sevenDaysLater.setHours(23, 59, 59, 999);

    // Filter events in date range
    const filtered = events.filter((e) => {
      const start = new Date(e.startAt);
      return start >= today && start <= sevenDaysLater;
    });

    // Sort chronologically
    filtered.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

    // Group by formatted date
    const groups: Record<string, { dateLabel: string; items: EventItem[] }> = {};
    
    filtered.forEach((e) => {
      const start = new Date(e.startAt);
      const dateKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      
      if (!groups[dateKey]) {
        const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', weekday: 'short' };
        // Output format: "May 24, Fri"
        const formatted = start.toLocaleDateString('en-US', options);
        // Replace commas or tweak format
        const parts = formatted.split(' '); // e.g. ["Fri,", "May", "24"]
        let dateLabel = formatted;
        if (parts.length >= 3) {
          const weekday = parts[0].replace(',', '');
          const month = parts[1];
          const day = parts[2];
          dateLabel = `${month} ${day}, ${weekday}`;
        }
        groups[dateKey] = { dateLabel, items: [] };
      }
      
      groups[dateKey].items.push(e);
    });

    return Object.entries(groups).map(([, val]) => val);
  }, [events]);

  return (
    <aside className="w-full lg:w-[260px] shrink-0 space-y-6 select-none border-b lg:border-b-0 lg:border-r border-zinc-100 lg:pr-6 pb-6 lg:pb-0">
      {/* 1. Mini Month Calendar */}
      <div className="bg-white border border-zinc-150 rounded-2xl p-4 shadow-sm">
        {/* Navigation */}
        <div className="flex items-center justify-between mb-3.5">
          <span className="text-xs font-bold text-zinc-950 font-sans">
            {monthNames[currentMonth]} {currentYear}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={handlePrevMonth}
              className="p-1 hover:bg-zinc-50 rounded text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1 hover:bg-zinc-50 rounded text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 text-center text-[10px] font-bold text-zinc-400 mb-2 font-sans">
          <span>Su</span>
          <span>Mo</span>
          <span>Tu</span>
          <span>We</span>
          <span>Th</span>
          <span>Fr</span>
          <span>Sa</span>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-y-1 text-center font-sans">
          {miniCalDays.map((d, index) => {
            const dateStr = `${d.year}-${String(d.month + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
            const isSelected = selectedDate === dateStr;
            const isToday = todayStr === dateStr;
            
            return (
              <button
                key={index}
                onClick={() => onDateSelect(dateStr)}
                className={`h-7 w-7 rounded-full text-xs font-semibold flex items-center justify-center mx-auto transition-all cursor-pointer ${
                  !d.isCurrentMonth
                    ? 'text-zinc-300 hover:bg-zinc-50'
                    : isSelected
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
                    : isToday
                    ? 'text-emerald-600 font-bold border border-emerald-500/30'
                    : 'text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                {d.day}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Calendars / Categories Checklist */}
      <div className="space-y-3.5">
        <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest leading-none">
          Calendars
        </h4>
        <div className="space-y-2.5">
          {CATEGORIES.map((cat) => {
            const isChecked = visibleTypes[cat.id] ?? true;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onToggleType(cat.id)}
                className="w-full flex items-center gap-2.5 text-left text-xs font-semibold text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer select-none"
              >
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                    isChecked
                      ? `${cat.color} text-white`
                      : 'border-zinc-300 bg-white hover:border-zinc-400'
                  }`}
                >
                  {isChecked && (
                    <svg
                      className="w-2.5 h-2.5 stroke-[3.5]"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span>{cat.label}</span>
              </button>
            );
          })}

          {/* Add Calendar Decorative Button */}
          <div className="pt-1.5 flex items-center gap-1 text-[11px] font-semibold text-zinc-400 cursor-not-allowed opacity-75">
            <Plus className="w-3.5 h-3.5" />
            <span>Add Calendar</span>
          </div>
        </div>
      </div>

      {/* 3. Upcoming Events (Next 7 Days) */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest leading-none">
            Upcoming (Next 7 days)
          </h4>
          <span className="text-[10px] font-semibold text-zinc-400 uppercase hover:text-zinc-600 cursor-pointer">
            View all
          </span>
        </div>

        {upcomingEventsGrouped.length === 0 ? (
          <div className="p-4 bg-zinc-50/50 border border-dashed border-zinc-150 rounded-2xl text-center">
            <Clock className="w-6 h-6 text-zinc-300 mx-auto mb-2" />
            <p className="text-[10px] text-zinc-400 font-medium">No events in the next 7 days</p>
          </div>
        ) : (
          <div className="space-y-4">
            {upcomingEventsGrouped.map((group, gIdx) => (
              <div key={gIdx} className="space-y-2">
                <span className="text-[10px] font-bold text-zinc-400 block font-mono">
                  {group.dateLabel}
                </span>
                <div className="space-y-1.5">
                  {group.items.map((item) => {
                    const category = CATEGORIES.find((cat) => cat.id === item.type);
                    const formattedTime = item.allDay
                      ? 'All day'
                      : new Date(item.startAt).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                          hour12: true,
                        });
                    
                    return (
                      <button
                        key={item.id}
                        onClick={() => onEventClick(item)}
                        className="w-full text-left p-2.5 bg-white border border-zinc-150 hover:border-zinc-250 hover:shadow-xs rounded-xl flex items-start gap-2.5 transition-all cursor-pointer duration-100 active:scale-[0.99]"
                      >
                        <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${category?.dot || 'bg-zinc-400'}`} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-zinc-800 truncate leading-tight">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1 text-[10px] text-zinc-400 font-semibold truncate leading-none">
                            <span>{formattedTime}</span>
                            {item.companyName && (
                              <>
                                <span className="text-zinc-200">•</span>
                                <span className="truncate">{item.companyName}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
