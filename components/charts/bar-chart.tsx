'use client';

import { useState } from 'react';

interface BarPoint {
  source: string;
  count: number;
  responseRate: number;
}

interface BarChartProps {
  data: BarPoint[];
}

export default function BarChart({ data }: BarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <div className="space-y-4 select-none w-full bg-white p-4">
      {data.length === 0 ? (
        <div className="w-full flex flex-col items-center justify-center h-[160px]">
          <span className="text-xs text-zinc-400 font-bold uppercase tracking-widest">No data available</span>
        </div>
      ) : (
        data.map((item, i) => (
          <div
            key={item.source}
            onMouseEnter={() => setHoveredIndex(i)}
            onMouseLeave={() => setHoveredIndex(null)}
            className={`space-y-1.5 p-2 rounded-xl border transition-all duration-100
              ${hoveredIndex === i 
                ? 'bg-zinc-50/50 border-zinc-200 shadow-2xs' 
                : 'bg-transparent border-transparent'
              }`}
          >
            {/* Labels */}
            <div className="flex justify-between items-baseline">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold text-zinc-800 truncate">{item.source}</span>
                <span className="text-[10px] text-zinc-400 font-bold font-mono">
                  {item.count} {item.count === 1 ? 'app' : 'apps'}
                </span>
              </div>
              <div className="flex items-baseline gap-0.5 font-mono">
                <span className="text-xs font-extrabold text-zinc-800">{item.responseRate}</span>
                <span className="text-[10px] text-zinc-400 font-bold">%</span>
              </div>
            </div>

            {/* Bar Track & Progress */}
            <div className="relative w-full h-3 bg-zinc-100 rounded-full overflow-hidden border border-zinc-200/50">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out bg-emerald-600"
                style={{ 
                  width: `${item.responseRate}%`,
                  opacity: hoveredIndex === null || hoveredIndex === i ? 1 : 0.8 
                }}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
}
