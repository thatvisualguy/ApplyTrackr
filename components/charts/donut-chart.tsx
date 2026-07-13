'use client';

import { useState, useMemo } from 'react';

interface DonutPoint {
  name: string;
  value: number;
}

interface DonutChartProps {
  data: DonutPoint[];
}

const PALETTE_COLORS = [
  '#3B82F6', // Applied (blue)
  '#60A5FA', // Interviewing (light blue)
  '#10B981', // Offer (emerald)
  '#EF4444', // Rejected (rose)
  '#059669', // Accepted (dark green)
];

const LIGHT_PALETTE_COLORS = [
  '#DBEAFE', // Applied light
  '#EFF6FF', // Interviewing light
  '#D1FAE5', // Offer light
  '#FEE2E2', // Rejected light
  '#D1FAE5', // Accepted light
];

export default function DonutChart({ data }: DonutChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const total = useMemo(() => {
    return data.reduce((acc, d) => acc + d.value, 0);
  }, [data]);

  const radius = 50;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius; // ~314.16

  // Pre-calculate segments
  const segments = useMemo(() => {
    let cumulativeValue = 0;
    
    return data.map((d, index) => {
      const percentage = total > 0 ? d.value / total : 0;
      const length = percentage * circumference;
      const offset = (cumulativeValue / total) * circumference;
      
      cumulativeValue += d.value;

      return {
        ...d,
        percentage: Math.round(percentage * 100),
        length,
        offset,
        color: PALETTE_COLORS[index % PALETTE_COLORS.length],
        lightColor: LIGHT_PALETTE_COLORS[index % LIGHT_PALETTE_COLORS.length],
      };
    });
  }, [data, total, circumference]);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 justify-center select-none w-full bg-white p-4">
      {total === 0 ? (
        <div className="w-full flex flex-col items-center justify-center h-[160px]">
          <span className="text-xs text-zinc-400 font-bold uppercase tracking-widest">No data available</span>
        </div>
      ) : (
        <>
          {/* SVG Donut */}
          <div className="relative w-36 h-36 shrink-0">
            <svg
              width="144"
              height="144"
              viewBox="0 0 120 120"
              className="transform -rotate-90 overflow-visible"
            >
              {segments.map((seg, i) => (
                <circle
                  key={seg.name}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={hoveredIndex === i ? strokeWidth + 2 : strokeWidth}
                  strokeDasharray={`${seg.length} ${circumference}`}
                  strokeDashoffset={-seg.offset}
                  strokeLinecap="round"
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="transition-all duration-150 cursor-pointer"
                  style={{
                    opacity: hoveredIndex === null || hoveredIndex === i ? 1 : 0.65,
                  }}
                />
              ))}
            </svg>

            {/* Inner Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Total</span>
              <span className="text-xl font-extrabold text-zinc-800 font-mono mt-1">
                {total}
              </span>
            </div>
          </div>

          {/* Donut Legend */}
          <div className="flex-1 space-y-2 w-full sm:w-auto">
            {segments.map((seg, i) => (
              <div
                key={seg.name}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`flex items-center justify-between gap-4 px-2.5 py-1.5 rounded-lg border transition-all duration-100
                  ${hoveredIndex === i 
                    ? 'bg-zinc-50 border-zinc-200 shadow-2xs' 
                    : 'bg-transparent border-transparent'
                  }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-[11px] font-bold text-zinc-700 truncate">{seg.name}</span>
                </div>
                <div className="flex items-baseline gap-1.5 font-mono text-[10px] shrink-0">
                  <span className="font-extrabold text-zinc-800">{seg.value}</span>
                  <span className="text-zinc-400">({seg.percentage}%)</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
