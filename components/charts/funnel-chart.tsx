'use client';

import { useState } from 'react';
import { ArrowDown } from 'lucide-react';

interface FunnelPoint {
  stage: string;
  count: number;
  percentage: number;
}

interface FunnelChartProps {
  data: FunnelPoint[];
}

const FUNNEL_COLORS = [
  'bg-emerald-600/10 border-emerald-500/20 text-emerald-800',
  'bg-emerald-600/20 border-emerald-500/30 text-emerald-800',
  'bg-emerald-600/35 border-emerald-500/40 text-white',
  'bg-emerald-600 border-emerald-600 text-white',
];

const FUNNEL_BARS = [
  'bg-zinc-100 hover:bg-zinc-200/60 border-zinc-200 text-zinc-700',
  'bg-emerald-50 hover:bg-emerald-100/60 border-emerald-150 text-emerald-800',
  'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500',
  'bg-emerald-950 hover:bg-emerald-900 text-white border-emerald-850',
];

export default function FunnelChart({ data }: FunnelChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const total = data.find((d) => d.stage === 'Applied')?.count || 0;

  return (
    <div className="flex flex-col items-center justify-center select-none w-full bg-white p-4 space-y-3.5">
      {total === 0 ? (
        <div className="w-full flex flex-col items-center justify-center h-[160px]">
          <span className="text-xs text-zinc-400 font-bold uppercase tracking-widest">No data available</span>
        </div>
      ) : (
        data.map((item, i) => {
          // Adjust width: let Applied be 100%, and others scale down based on percentage
          const widthPercent = Math.max(25, item.percentage);
          const barStyle = FUNNEL_BARS[i % FUNNEL_BARS.length];
          const isDarkBg = barStyle.includes('bg-emerald-600') || barStyle.includes('bg-emerald-950');

          return (
            <div key={item.stage} className="w-full flex flex-col items-center">
              {i > 0 && (
                <div className="py-1">
                  <ArrowDown className="w-3.5 h-3.5 text-zinc-300 stroke-[2.5]" />
                </div>
              )}
              
              <div
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`h-11 rounded-xl border flex items-center justify-between px-4 transition-all duration-150 cursor-pointer shadow-3xs active:scale-[0.99]
                  ${barStyle}
                  ${hoveredIndex === i ? 'scale-[1.01] shadow-2xs' : ''}`}
                style={{ 
                  width: `${widthPercent}%`,
                  minWidth: '160px',
                  opacity: hoveredIndex === null || hoveredIndex === i ? 1 : 0.85 
                }}
              >
                {/* Stage Title */}
                <span className="text-xs font-bold truncate pr-3">{item.stage}</span>
                
                {/* Conversion Progress */}
                <div className="flex items-baseline gap-2 font-mono shrink-0">
                  <span className="text-xs font-black">{item.count}</span>
                  <span className={`text-[9px] font-bold uppercase ${isDarkBg ? 'text-emerald-200' : 'text-zinc-400'}`}>
                    ({item.percentage}%)
                  </span>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
