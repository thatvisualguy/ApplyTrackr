'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, ChevronLeft, ChevronRight, Filter, Sparkles, Loader2 } from 'lucide-react';
import { EventItem } from '@/components/calendar/types';
import CalendarSidebar from '@/components/calendar/calendar-sidebar';
import CalendarGrid from '@/components/calendar/calendar-grid';
import EventModal from '@/components/calendar/event-modal';


const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function CalendarPage() {
  // Calendar Navigation State
  const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });

  // Sidebar Filters & Mobile toggle
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [visibleTypes, setVisibleTypes] = useState<Record<string, boolean>>({
    interview: true,
    follow_up: true,
    deadline: true,
    networking: true,
    personal: true,
  });

  // Events Data State
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | undefined>(undefined);

  const fetchEvents = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/events');
      const data = await res.json();
      if (res.ok && data.events) {
        setEvents(data.events);
      }
    } catch (err) {
      console.error('Error fetching events:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleMonthChange = (month: number, year: number) => {
    setCurrentMonth(month);
    setCurrentYear(year);
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentMonth(today.getMonth());
    setCurrentYear(today.getFullYear());
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    setSelectedDate(dateStr);
  };

  const handleToggleType = (type: string) => {
    setVisibleTypes((prev) => ({
      ...prev,
      [type]: !prev[type],
    }));
  };

  const handleEventClick = (event: EventItem) => {
    setEditingEvent(event);
    setIsModalOpen(true);
  };

  const handleCellClick = (dateStr: string) => {
    setSelectedDate(dateStr);
    setEditingEvent(undefined);
    setIsModalOpen(true);
  };

  const handleAddEventClick = () => {
    setEditingEvent(undefined);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6 flex flex-col min-h-0 h-full select-none">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-zinc-100 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 font-sans">Calendar</h1>
          <p className="text-xs text-zinc-500 mt-1 font-sans">
            Track interviews, follow-ups and important deadlines.
          </p>
        </div>

        {/* Header Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Today Button */}
          <button
            onClick={handleToday}
            className="px-3 py-1.5 border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-700 rounded-lg transition-colors cursor-pointer active:scale-95 duration-100"
          >
            Today
          </button>

          {/* Nav Prev / Next */}
          <div className="flex items-center border border-zinc-200 rounded-lg overflow-hidden bg-white">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-zinc-50 border-r border-zinc-200 text-zinc-600 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4.5 h-4.5" />
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-zinc-50 text-zinc-600 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Month/Year Display & Pick Selector */}
          <div className="relative">
            <select
              value={`${currentMonth}-${currentYear}`}
              onChange={(e) => {
                const [m, y] = e.target.value.split('-');
                setCurrentMonth(parseInt(m));
                setCurrentYear(parseInt(y));
              }}
              className="h-8 px-3 border border-zinc-200 rounded-lg text-xs font-bold text-zinc-700 bg-white focus:outline-none focus:border-emerald-600 transition-all cursor-pointer"
            >
              {/* Generate selections around current year */}
              {[-1, 0, 1].map((offset) => {
                const y = new Date().getFullYear() + offset;
                return monthNames.map((name, mIdx) => (
                  <option key={`${mIdx}-${y}`} value={`${mIdx}-${y}`}>
                    {name} {y}
                  </option>
                ));
              })}
            </select>
          </div>

          {/* Mobile Filter Toggle */}
          <button
            onClick={() => setShowMobileSidebar(!showMobileSidebar)}
            className="lg:hidden p-1.5 border border-zinc-200 hover:bg-zinc-50 text-zinc-600 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <Filter className="w-4 h-4" />
            <span>Filters</span>
          </button>

          {/* Add Event Button */}
          <button
            onClick={handleAddEventClick}
            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer active:scale-95 duration-100 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Event</span>
          </button>
        </div>
      </div>

      {/* 2. Workspace Body Layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start relative min-h-0 flex-1">
        {/* Sidebar Container (Responsive) */}
        <div
          className={`${
            showMobileSidebar ? 'block' : 'hidden lg:block'
          } w-full lg:w-auto absolute lg:relative top-0 left-0 bg-zinc-50 lg:bg-transparent z-20 p-4 lg:p-0 rounded-2xl border lg:border-none border-zinc-150 shadow-md lg:shadow-none`}
        >
          <CalendarSidebar
            currentMonth={currentMonth}
            currentYear={currentYear}
            onMonthChange={handleMonthChange}
            selectedDate={selectedDate}
            onDateSelect={(d) => {
              setSelectedDate(d);
              setShowMobileSidebar(false); // Close sidebar on mobile select
            }}
            visibleTypes={visibleTypes}
            onToggleType={handleToggleType}
            events={events}
            onEventClick={handleEventClick}
          />
        </div>

        {/* Main Grid View */}
        <div className="flex-1 w-full relative">
          {isLoading && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-xs flex items-center justify-center z-10 rounded-2xl">
              <div className="flex flex-col items-center gap-2 text-zinc-500 font-semibold text-xs">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                <span>Loading Events...</span>
              </div>
            </div>
          )}

          <CalendarGrid
            currentMonth={currentMonth}
            currentYear={currentYear}
            selectedDate={selectedDate}
            visibleTypes={visibleTypes}
            events={events}
            onEventClick={handleEventClick}
            onCellClick={handleCellClick}
          />
        </div>
      </div>

      {/* 3. Event Modal Dialog */}
      {isModalOpen && (
        <EventModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingEvent(undefined);
          }}
          onSuccess={fetchEvents}
          selectedDate={selectedDate}
          event={editingEvent}
        />
      )}
    </div>
  );
}
