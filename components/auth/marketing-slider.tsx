'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, Calendar, TrendingUp, FileText, CheckCircle2, Clock } from 'lucide-react';

interface Slide {
  id: number;
  title: string;
  subtitle: string;
  visual: React.ReactNode;
}

export function MarketingSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides: Slide[] = [
    {
      id: 0,
      title: 'Track every application',
      subtitle: 'Stay organized and never miss a follow-up with our intuitive visual pipeline.',
      visual: (
        <div className="relative w-full max-w-[340px] aspect-[4/3] bg-white rounded-xl border border-zinc-100 p-5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] overflow-hidden">
          <div className="flex justify-between items-start mb-4">
            <div>
              <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Applications</span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-3xl font-semibold text-zinc-900 tracking-tight">24</span>
                <span className="text-xs font-semibold text-emerald-600 flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                  +20% this month
                </span>
              </div>
            </div>
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>

          {/* Simple Sparkline Area Chart */}
          <div className="h-[70px] w-full mt-2 relative">
            <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.15" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Path matching the curve in mockup */}
              <path
                d="M0,25 Q15,10 30,18 T60,8 T90,12 T100,5"
                fill="none"
                stroke="#10b981"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M0,25 Q15,10 30,18 T60,8 T90,12 T100,5 L100,30 L0,30 Z"
                fill="url(#chartGradient)"
              />
            </svg>
          </div>

          {/* Mini Status Breakdown Cards */}
          <div className="grid grid-cols-2 gap-2 mt-4">
            <div className="flex items-center justify-between p-2 bg-zinc-50 rounded-lg border border-zinc-100/50">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-400"></span>
                <span className="text-xs font-medium text-zinc-600">Applied</span>
              </div>
              <span className="text-xs font-semibold text-zinc-900">12</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-zinc-50 rounded-lg border border-zinc-100/50">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                <span className="text-xs font-medium text-zinc-600">Interview</span>
              </div>
              <span className="text-xs font-semibold text-zinc-900">7</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-zinc-50 rounded-lg border border-zinc-100/50">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="text-xs font-medium text-zinc-600">Offer</span>
              </div>
              <span className="text-xs font-semibold text-zinc-900">3</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-zinc-50 rounded-lg border border-zinc-100/50">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span className="text-xs font-medium text-zinc-600">Rejected</span>
              </div>
              <span className="text-xs font-semibold text-zinc-900">2</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 1,
      title: 'Prepare for interviews',
      subtitle: 'Keep your schedules, event timelines, and core resumes organized and connected.',
      visual: (
        <div className="flex flex-col gap-2.5 w-full max-w-[340px]">
          {/* Card 1: Interview */}
          <div className="bg-white rounded-xl border border-zinc-100 p-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex gap-3 items-center">
            <div className="p-2.5 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider">Upcoming interview</span>
                <span className="text-[10px] text-zinc-400">May 24, 10:00 AM</span>
              </div>
              <p className="text-sm font-semibold text-zinc-900 truncate mt-0.5">Google</p>
              <p className="text-xs text-zinc-500 truncate">Software Engineer</p>
            </div>
          </div>

          {/* Card 2: Follow Up */}
          <div className="bg-white rounded-xl border border-zinc-100 p-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex gap-3 items-center">
            <div className="p-2.5 bg-blue-50 rounded-lg text-blue-600 shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-blue-700 uppercase tracking-wider">Follow up</span>
                <span className="text-[10px] text-zinc-400">Last contact 5d ago</span>
              </div>
              <p className="text-sm font-semibold text-zinc-900 truncate mt-0.5">Amazon</p>
              <p className="text-xs text-zinc-500 truncate">Application Status: Interview</p>
            </div>
          </div>

          {/* Card 3: Resume */}
          <div className="bg-white rounded-xl border border-zinc-100 p-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex gap-3 items-center">
            <div className="p-2.5 bg-rose-50 rounded-lg text-rose-600 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-rose-700 uppercase tracking-wider">Resume.pdf</span>
                <span className="text-[10px] text-emerald-600 font-medium bg-emerald-50 px-1.5 py-0.5 rounded">Default</span>
              </div>
              <p className="text-sm font-semibold text-zinc-900 truncate mt-0.5">Software Engineer Resume</p>
              <p className="text-xs text-zinc-500 truncate">Uploaded 2 days ago</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      title: 'All your search, in one place.',
      subtitle: 'A single, unified workspace engineered for simplicity, organization, and effectiveness.',
      visual: (
        <div className="relative w-full max-w-[340px] aspect-[4/3] flex items-center justify-center">
          {/* Conceptual Workspace Illustration */}
          <div className="relative w-36 h-36 flex items-center justify-center">
            <div className="absolute inset-0 bg-emerald-50 rounded-full scale-110 opacity-70 animate-pulse"></div>
            <div className="absolute inset-0 bg-emerald-100/40 rounded-full scale-90"></div>
            
            {/* Folder / Briefcase Graphic */}
            <div className="relative z-10 w-24 h-20 bg-emerald-600 rounded-xl shadow-[0_8px_30px_rgba(16,185,129,0.3)] flex flex-col justify-between p-3.5 text-white">
              <div className="flex justify-between items-start">
                <div className="w-6 h-1.5 bg-white/30 rounded-full"></div>
                <div className="w-2.5 h-2.5 bg-white/20 rounded-full flex items-center justify-center">
                  <span className="w-1 h-1 bg-white rounded-full"></span>
                </div>
              </div>
              
              <div className="flex justify-between items-end">
                <Briefcase className="w-7 h-7 stroke-[1.5]" />
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-white/40"></span>
                </div>
              </div>
            </div>

            {/* Float Elements */}
            <motion.div 
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              className="absolute -top-2 -right-2 p-2 bg-white rounded-lg border border-zinc-100 shadow-md text-blue-500"
            >
              <Calendar className="w-4 h-4" />
            </motion.div>
            
            <motion.div 
              animate={{ y: [0, 6, 0] }}
              transition={{ repeat: Infinity, duration: 3.5, ease: "easeInOut", delay: 0.5 }}
              className="absolute -bottom-2 -left-2 p-2 bg-white rounded-lg border border-zinc-100 shadow-md text-emerald-500"
            >
              <CheckCircle2 className="w-4 h-4" />
            </motion.div>
          </div>
        </div>
      ),
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  return (
    <div className="w-full max-w-md flex flex-col items-center justify-center text-center p-8">
      {/* Visual Canvas */}
      <div className="h-[260px] w-full flex items-center justify-center mb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, y: 15, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.96 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="w-full flex items-center justify-center"
          >
            {slides[currentSlide].visual}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Copy / Typography */}
      <div className="min-h-[110px] flex flex-col justify-start">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <h3 className="text-2xl font-semibold text-zinc-900 tracking-tight mb-2.5">
              {slides[currentSlide].title}
            </h3>
            <p className="text-sm text-zinc-500 leading-relaxed max-w-[32ch] mx-auto">
              {slides[currentSlide].subtitle}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Slide Indicators */}
      <div className="flex gap-2 mt-8">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentSlide(index)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === currentSlide ? 'w-6 bg-emerald-600' : 'w-1.5 bg-zinc-200 hover:bg-zinc-300'
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
