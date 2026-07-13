'use client';

import { Bell, Sparkles, Clock } from 'lucide-react';

export default function RemindersPage() {
  return (
    <div className="space-y-6 select-none">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 font-sans">Reminders</h1>
        <p className="text-xs text-zinc-500 mt-1.5">
          Track follow-ups, interview preps, and tasks.
        </p>
      </div>

      {/* Placeholder Workspace Card */}
      <div className="bg-white border border-zinc-150 border-dashed rounded-2xl p-12 text-center max-w-lg mx-auto shadow-sm flex flex-col items-center justify-center min-h-[300px] mt-10">
        <div className="absolute top-4 right-4 bg-zinc-50 border border-zinc-150 rounded-full px-2 py-0.5 text-[9px] text-zinc-400 font-bold flex items-center gap-1">
          <Sparkles className="w-2.5 h-2.5" />
          Coming in Phase 2
        </div>

        <div className="w-16 h-16 bg-zinc-50 text-zinc-400 border border-zinc-100 rounded-full flex items-center justify-center mb-6 shadow-inner">
          <Bell className="w-8 h-8 stroke-[1.5]" />
        </div>
        
        <h2 className="text-base font-bold text-zinc-700">Follow-Up Reminders</h2>
        <p className="text-xs text-zinc-400 mt-2 max-w-[320px] leading-relaxed mx-auto">
          Get notified when applications need follow-up emails, track upcoming recruiter call schedules, and keep your job hunt moving.
        </p>
        
        <div className="mt-6 flex items-center gap-2 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
          <Clock className="w-3.5 h-3.5" />
          Scheduled for Phase 2 Rollout
        </div>
      </div>
    </div>
  );
}
