'use client';

import { useMemo } from 'react';

import { EventItem } from './types';


interface CalendarGridProps {
  currentMonth: number; // 0-indexed
  currentYear: number;
  selectedDate: string; // YYYY-MM-DD
  visibleTypes: Record<string, boolean>;
  events: EventItem[];
  onEventClick: (event: EventItem) => void;
  onCellClick: (dateStr: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CATEGORY_STYLES: Record<string, string> = {
  interview: 'bg-blue-50/70 border border-blue-150 hover:bg-blue-50 text-blue-700 text-left',
  follow_up: 'bg-emerald-50/70 border border-emerald-150 hover:bg-emerald-50 text-emerald-700 text-left',
  deadline: 'bg-rose-50/70 border border-rose-150 hover:bg-rose-50 text-rose-700 text-left',
  networking: 'bg-amber-50/70 border border-amber-150 hover:bg-amber-50 text-amber-700 text-left',
  personal: 'bg-purple-50/70 border border-purple-150 hover:bg-purple-50 text-purple-700 text-left',
};

const CATEGORY_DOTS: Record<string, string> = {
  interview: 'bg-blue-500',
  follow_up: 'bg-emerald-500',
  deadline: 'bg-rose-500',
  networking: 'bg-amber-500',
  personal: 'bg-purple-500',
};

export default function CalendarGrid({
  currentMonth,
  currentYear,
  selectedDate,
  visibleTypes,
  events,
  onEventClick,
  onCellClick,
}: CalendarGridProps) {
  // Generate all 42 calendar slots for the month view
  const gridDays = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevTotalDays = new Date(currentYear, currentMonth, 0).getDate();

    const days = [];
    
    // Prev month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const day = prevTotalDays - i;
      const month = currentMonth === 0 ? 11 : currentMonth - 1;
      const year = currentMonth === 0 ? currentYear - 1 : currentYear;
      days.push({ day, month, year, isCurrentMonth: false });
    }

    // Current month
    for (let i = 1; i <= totalDays; i++) {
      days.push({ day: i, month: currentMonth, year: currentYear, isCurrentMonth: true });
    }

    // Next month padding
    const remainingSlots = 42 - days.length;
    for (let i = 1; i <= remainingSlots; i++) {
      const month = currentMonth === 11 ? 0 : currentMonth + 1;
      const year = currentMonth === 11 ? currentYear + 1 : currentYear;
      days.push({ day: i, month, year, isCurrentMonth: false });
    }

    return days;
  }, [currentMonth, currentYear]);

  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  // Map events to days for quick lookup
  const eventsByDay = useMemo(() => {
    const map: Record<string, EventItem[]> = {};

    events.forEach((event) => {
      // Filter out hidden categories
      if (!visibleTypes[event.type]) return;

      const date = new Date(event.startAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      
      if (!map[key]) {
        map[key] = [];
      }
      map[key].push(event);
    });

    // Sort chronologically within each day
    Object.keys(map).forEach((key) => {
      map[key].sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
    });

    return map;
  }, [events, visibleTypes]);

  return (
    <div className="flex-1 flex flex-col min-w-0 select-none">
      {/* Weekday Headers */}
      <div className="grid grid-cols-7 text-center border-b border-zinc-100 pb-2.5">
        {WEEKDAYS.map((day) => (
          <span key={day} className="text-xs font-bold text-zinc-400 font-sans">
            {day}
          </span>
        ))}
      </div>

      {/* Grid cells */}
      <div className="grid grid-cols-7 gap-[1px] bg-zinc-200 border border-zinc-200 rounded-2xl overflow-hidden shadow-sm mt-3 flex-1 min-h-[600px]">
        {gridDays.map((d, index) => {
          const dateStr = `${d.year}-${String(d.month + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
          const isSelected = selectedDate === dateStr;
          const isToday = todayStr === dateStr;
          const dayEvents = eventsByDay[dateStr] || [];
          
          // Display max 3 events in card, rest as "+ X more"
          const displayEvents = dayEvents.slice(0, 3);
          const extraCount = dayEvents.length - 3;

          return (
            <div
              key={index}
              onClick={(e) => {
                // If they clicked on the container cell directly
                if (e.target === e.currentTarget) {
                  onCellClick(dateStr);
                }
              }}
              className={`bg-white min-h-[100px] flex flex-col p-2.5 transition-colors cursor-pointer group ${
                !d.isCurrentMonth ? 'bg-zinc-50/50' : ''
              } ${isSelected ? 'bg-emerald-50/10' : ''}`}
            >
              {/* Day Header */}
              <div className="flex justify-between items-center mb-1.5 pointer-events-none">
                <span
                  className={`text-[11px] font-bold h-5 w-5 flex items-center justify-center rounded-full leading-none font-mono ${
                    !d.isCurrentMonth
                      ? 'text-zinc-300'
                      : isToday
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : isSelected
                      ? 'text-emerald-600 font-black'
                      : 'text-zinc-700 group-hover:text-zinc-950'
                  }`}
                >
                  {d.day}
                </span>
                
                {/* Visual hover indicator to add event */}
                <span className="opacity-0 group-hover:opacity-100 text-[10px] font-bold text-emerald-600 transition-opacity">
                  + Add
                </span>
              </div>

              {/* Event Chips List */}
              <div className="flex-1 space-y-1 overflow-y-auto min-h-0 select-text">
                {displayEvents.map((event) => {
                  const style = CATEGORY_STYLES[event.type] || '';
                  const dotColor = CATEGORY_DOTS[event.type] || 'bg-zinc-400';
                  const eventTime = event.allDay
                    ? 'All day'
                    : new Date(event.startAt).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                      });

                  return (
                    <button
                      key={event.id}
                      onClick={(e) => {
                        e.stopPropagation(); // Stop opening the empty cell click
                        onEventClick(event);
                      }}
                      className={`w-full p-1.5 rounded-lg transition-all duration-75 text-[10px] font-bold flex flex-col gap-0.5 cursor-pointer leading-tight active:scale-[0.98] ${style}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
                        <span className="truncate flex-1 font-semibold">{event.title}</span>
                      </div>
                      <div className="flex items-center gap-1 opacity-70 pl-3">
                        <span className="font-mono text-[9px]">{eventTime}</span>
                      </div>
                    </button>
                  );
                })}

                {/* More badge */}
                {extraCount > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onCellClick(dateStr); // Just open modal or view selected date
                    }}
                    className="w-full text-center text-[9px] font-bold text-zinc-400 hover:text-zinc-600 py-0.5 bg-zinc-50 border border-zinc-150 rounded hover:bg-zinc-100 transition-all block cursor-pointer"
                  >
                    + {extraCount} more
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
