import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { SERIES_COLORS } from '../constants';

interface ChartPoint {
  month: string;
  value: number;
}

export interface ChartSeries {
  name: string;
  data: ChartPoint[];
}

interface TrendChartProps {
  data: ChartPoint[];
  /** Quando vem com 2+ séries, desenha a comparação em vez de uma linha só. */
  series?: ChartSeries[];
  title?: string;
  periodLabel?: string;
}

export const TrendChart: React.FC<TrendChartProps> = ({
  data,
  series,
  title = 'Interesse ao longo do tempo',
  periodLabel = 'Últimos 30 dias',
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const width = 340;
  const height = 130;
  const paddingX = 14;
  const paddingTop = 16;
  const paddingBottom = 26;

  const innerWidth = width - paddingX * 2;
  const innerHeight = height - paddingTop - paddingBottom;

  const minValue = 0;
  const maxValue = 100;

  // Comparação = 2+ séries; senão, a linha única de `data`
  const rows: ChartSeries[] =
    series && series.length > 1 ? series : [{ name: '', data }];

  const base = rows[0]?.data ?? [];
  const denom = Math.max(1, base.length - 1);
  const xAt = (index: number) => paddingX + (index / denom) * innerWidth;
  const yAt = (value: number) =>
    paddingTop + innerHeight - ((value - minValue) / (maxValue - minValue)) * innerHeight;

  const toPoints = (row: ChartSeries) =>
    row.data.map((d, index) => ({
      x: xAt(index),
      y: yAt(d.value),
      month: d.month,
      value: d.value,
    }));

  // Eixo X / área de hover seguem a primeira série (as demais usam o mesmo x)
  const points = toPoints(rows[0]);
  const seriesPoints = rows.map(toPoints);

  // Construct SVG path string with smooth bezier curves
  const makeSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length < 2) return '';
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = i > 0 ? pts[i - 1] : pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = i !== pts.length - 2 ? pts[i + 2] : p2;

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  };

  const isMulti = rows.length > 1;
  const linePaths = seriesPoints.map(makeSmoothPath);
  const linePath = linePaths[0];

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${height - paddingBottom} L ${points[0].x} ${height - paddingBottom} Z`
      : '';

  const activeIndex =
    hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < points.length
      ? hoveredIndex
      : points.length - 1;
  const activePoint = activeIndex >= 0 ? points[activeIndex] : undefined;

  const isAscending =
    base.length > 1 && base[base.length - 1].value >= base[0].value;

  return (
    <div className="rounded-xl border p-3.5 transition-all duration-200 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 backdrop-blur-sm shadow-xs">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <TrendingUp size={15} className="text-emerald-600 shrink-0" />
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
            {title}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700/60">
            {periodLabel}
          </span>
          <span className="text-[10px] text-slate-600 dark:text-slate-300">
            Pico: <strong className="text-slate-700 dark:text-slate-200">100</strong>
          </span>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full overflow-hidden select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
        >
          <defs>
            <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
              <stop offset="90%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="lineStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>

          {/* Horizontal guidelines */}
          {[0.25, 0.5, 0.75].map((pct) => {
            const y = paddingTop + innerHeight * (1 - pct);
            return (
              <line
                key={pct}
                x1={paddingX}
                y1={y}
                x2={width - paddingX}
                y2={y}
                stroke="currentColor"
                strokeDasharray="2 3"
                className="text-slate-200 dark:text-slate-800/80"
                strokeWidth="1"
              />
            );
          })}

          {/* Area fill — só na linha única (com N áreas sobrepostas fica ilegível) */}
          {!isMulti && areaPath && <path d={areaPath} fill="url(#trendGradient)" />}

          {/* Trend line(s) */}
          {isMulti ? (
            rows.map((row, i) => {
              const pts = seriesPoints[i];
              if (pts.length < 2) return null;
              return (
                <path
                  key={row.name}
                  d={linePaths[i]}
                  fill="none"
                  stroke={SERIES_COLORS[i % SERIES_COLORS.length]}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })
          ) : (
            <path
              d={linePath}
              fill="none"
              stroke="url(#lineStroke)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Hover indicator vertical line */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={paddingTop}
              x2={activePoint.x}
              y2={height - paddingBottom}
              stroke="currentColor"
              strokeDasharray="3 3"
              className="text-emerald-500/50"
              strokeWidth="1"
            />
          )}

          {/* Data interactive touch/hover points */}
          {points.map((pt, i) => (
            <g key={i}>
              {isMulti
                ? seriesPoints.map((pts, si) =>
                    pts[i] ? (
                      <circle
                        key={si}
                        cx={pts[i].x}
                        cy={pts[i].y}
                        r={activeIndex === i ? 4 : 2}
                        fill={SERIES_COLORS[si % SERIES_COLORS.length]}
                        className="transition-all duration-150 stroke-white dark:stroke-slate-900"
                        strokeWidth={activeIndex === i ? 2 : 0}
                      />
                    ) : null,
                  )
                : null}
              {!isMulti && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={activeIndex === i ? 4.5 : 2}
                  className={`transition-all duration-150 ${
                    activeIndex === i
                      ? 'fill-emerald-400 stroke-2 stroke-white dark:stroke-slate-900 shadow'
                      : 'fill-emerald-600/70 hover:fill-emerald-400'
                  }`}
                />
              )}
              {/* Invisible larger hit area for easy hover/tap */}
              <rect
                x={pt.x - 12}
                y={0}
                width={24}
                height={height}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(i)}
                onClick={() => setHoveredIndex(i)}
              />
            </g>
          ))}

          {/* X Axis Month Labels */}
          {points
            .filter((_, idx) => idx === 0 || idx === 3 || idx === 7 || idx === points.length - 1)
            .map((pt) => (
              <text
                key={pt.x}
                x={pt.x}
                y={height - 8}
                textAnchor="middle"
                fontSize="9"
                className="fill-slate-600 dark:fill-slate-300 font-medium"
              >
                {pt.month}
              </text>
            ))}
        </svg>

        {/* Hover Floating Tooltip Badge */}
        {activePoint && (
          <div
            className={`absolute top-1 pointer-events-none transition-all duration-150 text-[10px] font-semibold px-2 py-1 rounded-full border shadow-sm bg-slate-900 text-emerald-400 border-slate-700 dark:bg-slate-800 dark:text-emerald-300 dark:border-slate-600 flex flex-col gap-0.5 ${
              isMulti ? 'min-w-[110px]' : 'flex-row items-center gap-1.5'
            }`}
            style={{
              left: `${Math.min(
                Math.max(activePoint.x - 35, 10),
                isMulti ? width - 130 : width - 90,
              )}px`,
            }}
          >
            <span className="text-slate-300 dark:text-slate-400">
              {activePoint.month}
            </span>
            {isMulti ? (
              rows.map((row, i) => {
                const value = row.data[activeIndex]?.value;
                return (
                  <span key={row.name} className="flex items-center gap-1.5 text-white">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: SERIES_COLORS[i % SERIES_COLORS.length],
                      }}
                    />
                    <span className="truncate max-w-[86px]">{row.name}</span>
                    <strong>{value ?? '-'}</strong>
                  </span>
                );
              })
            ) : (
              <span className="text-white font-bold">
                {activePoint.value}/100
              </span>
            )}
          </div>
        )}
      </div>

      {/* Legend & caption */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-[10px] text-slate-600 dark:text-slate-300">
        {isMulti ? (
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            {rows.map((row, i) => (
              <span key={row.name} className="inline-flex items-center gap-1 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: SERIES_COLORS[i % SERIES_COLORS.length] }}
                />
                <span className="truncate max-w-[80px] font-medium text-slate-700 dark:text-slate-200">
                  {row.name}
                </span>
              </span>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            <span>Interesse relativo (Google Trends Index)</span>
          </div>
        )}
        {isMulti ? (
          <span className="shrink-0">escala conjunta 0–100</span>
        ) : (
          <span
            className={`font-medium ${
              isAscending
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-500 dark:text-rose-400'
            }`}
          >
            {isAscending ? 'Tendência ascendente' : 'Tendência descendente'}
          </span>
        )}
      </div>
    </div>
  );
};
