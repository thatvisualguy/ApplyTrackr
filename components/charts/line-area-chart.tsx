'use client';

import { useState, useMemo, useRef, useEffect } from 'react';

interface DataPoint {
  label: string;
  count: number;
}

interface LineAreaChartProps {
  data: DataPoint[];
}

export default function LineAreaChart({ data }: LineAreaChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(500);
  const height = 240;

  // Handle responsiveness
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        setWidth(entry.contentRect.width || 500);
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const padding = { top: 20, right: 20, bottom: 35, left: 35 };

  // Calculate stats
  const maxCount = useMemo(() => {
    const max = Math.max(...data.map((d) => d.count), 0);
    return max === 0 ? 5 : Math.ceil(max * 1.2); // Add padding to top of chart
  }, [data]);

  // Generate grid values for Y-axis (4 subdivisions)
  const yTicks = useMemo(() => {
    const ticks = [];
    const step = maxCount / 4;
    for (let i = 0; i <= 4; i++) {
      ticks.push(Math.round(step * i));
    }
    return ticks;
  }, [maxCount]);

  // Calculate coordinates
  const points = useMemo(() => {
    if (data.length === 0) return [];
    
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const xStep = data.length > 1 ? chartWidth / (data.length - 1) : chartWidth;

    return data.map((d, index) => {
      const x = padding.left + index * xStep;
      const y = padding.top + chartHeight - (d.count / maxCount) * chartHeight;
      return { x, y, label: d.label, count: d.count };
    });
  }, [data, width, maxCount]);

  // SVG Path generator
  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    
    // Draw straight line path (or we can build Bezier curves)
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      path += ` L ${points[i].x} ${points[i].y}`;
    }
    return path;
  }, [points]);

  // SVG Area path generator
  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    const bottomY = height - padding.bottom;
    return `${linePath} L ${points[points.length - 1].x} ${bottomY} L ${points[0].x} ${bottomY} Z`;
  }, [points, linePath]);

  // Handle mouse move to find closest point
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    if (points.length === 0) return;
    
    const svgRect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - svgRect.left;
    const mouseY = e.clientY - svgRect.top;
    
    // Find closest point by X coordinate
    let closestIdx = 0;
    let minDiff = Infinity;
    
    points.forEach((p, idx) => {
      const diff = Math.abs(p.x - mouseX);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });

    setHoveredIndex(closestIdx);
    
    // Tooltip position (above the hovered dot)
    const hoveredPoint = points[closestIdx];
    setTooltipPos({
      x: hoveredPoint.x,
      y: hoveredPoint.y - 12,
    });
  };

  const handleMouseLeave = () => {
    setHoveredIndex(null);
  };

  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  return (
    <div ref={containerRef} className="w-full relative select-none">
      {data.length === 0 ? (
        <div className="w-full flex flex-col items-center justify-center bg-white border border-zinc-150 rounded-2xl h-[240px]">
          <span className="text-xs text-zinc-400 font-bold uppercase tracking-widest">No data available</span>
        </div>
      ) : (
        <>
          <svg
            width={width}
            height={height}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="overflow-visible cursor-crosshair"
          >
            {/* Gradients */}
            <defs>
              <linearGradient id="chartAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.00" />
              </linearGradient>
            </defs>

            {/* Y Axis Grid Lines */}
            {yTicks.map((tick, i) => {
              const y = padding.top + chartHeight - (tick / maxCount) * chartHeight;
              return (
                <g key={i} className="opacity-40">
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={width - padding.right}
                    y2={y}
                    stroke="#E5E7EB"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padding.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="text-[9px] font-bold text-zinc-400 font-mono"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* X Axis labels (Show subset to avoid clutter) */}
            {points.map((p, i) => {
              // Show every Nth label depending on data length
              const interval = Math.max(1, Math.ceil(data.length / 6));
              if (i % interval !== 0 && i !== data.length - 1) return null;

              return (
                <text
                  key={i}
                  x={p.x}
                  y={height - padding.bottom + 18}
                  textAnchor="middle"
                  className="text-[9px] font-bold text-zinc-400 font-sans"
                >
                  {p.label}
                </text>
              );
            })}

            {/* Area Path */}
            <path d={areaPath} fill="url(#chartAreaGradient)" />

            {/* Line Path */}
            <path
              d={linePath}
              fill="none"
              stroke="#10B981"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Hover Guide Line */}
            {hoveredIndex !== null && points[hoveredIndex] && (
              <line
                x1={points[hoveredIndex].x}
                y1={padding.top}
                x2={points[hoveredIndex].x}
                y2={height - padding.bottom}
                stroke="#10B981"
                strokeWidth="1"
                strokeDasharray="4 4"
                className="opacity-60"
              />
            )}

            {/* Hover Dot */}
            {hoveredIndex !== null && points[hoveredIndex] && (
              <circle
                cx={points[hoveredIndex].x}
                cy={points[hoveredIndex].y}
                r="5"
                fill="#10B981"
                stroke="#FFFFFF"
                strokeWidth="2"
                className="shadow-sm"
              />
            )}
          </svg>

          {/* HTML Overlay Tooltip (Absolute positions) */}
          {hoveredIndex !== null && points[hoveredIndex] && (
            <div
              style={{
                position: 'absolute',
                left: `${tooltipPos.x}px`,
                top: `${tooltipPos.y}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="bg-zinc-900 text-white rounded-lg shadow-lg px-2.5 py-1.5 z-20 text-[10px] pointer-events-none border border-zinc-800 flex flex-col font-sans gap-0.5 leading-none transition-all duration-75 min-w-[72px] text-center"
            >
              <span className="font-bold text-zinc-400">{points[hoveredIndex].label}</span>
              <span className="text-sm font-extrabold text-emerald-400 font-mono mt-0.5">
                {points[hoveredIndex].count} {points[hoveredIndex].count === 1 ? 'App' : 'Apps'}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
