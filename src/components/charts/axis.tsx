// What the drawings share. Every number drawn is also in the "Show all numbers" table.
import type { CSSProperties } from 'react';

export const W = 340, H = 132, TOP = 8, LEFT = 30;
// x (0 to 1) places a point in real time on a line chart.
export interface Group { label: string | number; values: number[]; read: string; partial?: boolean; empty?: boolean; x?: number }
// fit: start the axis near the lowest value instead of zero (for weight). unit: name the last value.
export interface ChartProps { groups: Group[]; colors: string[]; label: string; grouped?: boolean; fit?: boolean; unit?: string }

export const niceMax = (v: number) => [1, 2, 4, 6, 8, 10, 12, 16, 20, 24, 40, 60, 80, 100, 160, 200, 300, 400, 600, 800, 1000].find(n => n >= v) ?? Math.ceil(v / 500) * 500;
export const everyNth = (groups: Group[], i: number) => (groups[0].x != null ? i === 0 || i === groups.length - 1 : groups.length <= 10 || i % 5 === 0);
export const tint = (color: string, width?: string) => ({ '--c': `var(${color})`, width }) as CSSProperties;

export function GridLines({ ticks, y }: { ticks: number[]; y: (v: number) => number }) {
  return ticks.map(v => [
    <line key={v} x1={LEFT} x2={W} y1={y(v)} y2={y(v)} className="grid" />,
    <text key={`${v} name`} x={LEFT - 6} y={y(v) + 4} textAnchor="end">{+v.toFixed(2)}</text>,
  ]);
}
