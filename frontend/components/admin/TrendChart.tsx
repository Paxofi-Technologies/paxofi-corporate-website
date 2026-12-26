"use client";

import { useEffect, useRef, useState } from "react";
import type { AnalyticsReport } from "@/lib/admin-api";
import { niceStep, plural } from "@/lib/staff-overview";

const number = new Intl.NumberFormat("en-GB");

export function formatChartDay(day: string, short = false): string {
  const date = new Date(`${day}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", short ? { day: "numeric", month: "short", timeZone: "UTC" } : { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(date);
}

/**
 * Page views per day: one line with a light fill, hairline grid and a readout
 * that follows the pointer. The picture is one image with a summary for screen
 * readers; every value is in Analytics' "Show as a table".
 */
export default function TrendChart({ daily }: { daily: AnalyticsReport["daily"] }) {
  const [active, setActive] = useState<number | null>(null);
  // Drawn at the container's real width, so text keeps its size on every screen.
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  if (daily.length === 0) return <p className="admin-empty">No visits in this period.</p>;

  const height = width < 480 ? 200 : 250;
  const pad = { top: 12, right: 8, bottom: 30, left: 44 };
  const plotW = width - pad.left - pad.right;
  const base = height - pad.bottom;
  const max = Math.max(1, ...daily.map((d) => d.views));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const last = daily.length - 1;
  const x = (i: number) => pad.left + (last === 0 ? plotW / 2 : (i * plotW) / last);
  const y = (v: number) => base - (v / top) * (base - pad.top);
  const line = daily.map((d, i) => `${x(i).toFixed(1)} ${y(d.views).toFixed(1)}`).join("L");
  const labels = Math.min(daily.length, Math.max(2, Math.min(7, Math.floor(plotW / 90))));
  const labelled = labels < 2 ? [0] : Array.from({ length: labels }, (_, k) => Math.round((k * last) / (labels - 1)));
  // The period can become shorter while the pointer rests on the chart.
  const at = active === null || active > last ? null : active;
  const shown = at === null ? null : daily[at];

  return (
    <div
      className="chart"
      ref={box}
      onPointerMove={(event) => {
        const from = event.currentTarget.getBoundingClientRect().left;
        setActive(Math.max(0, Math.min(last, Math.round(((event.clientX - from - pad.left) / plotW) * last))));
      }}
      onPointerLeave={() => setActive(null)}
    >
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Page views per day, ${daily.length} days, highest ${number.format(max)}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="chart-grid" />
            <text x={pad.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="chart-axis">{number.format(t)}</text>
          </g>
        ))}
        {labelled.map((i, k) => (
          <text key={i} x={x(i)} y={height - 6} textAnchor={k === 0 ? "start" : i === last ? "end" : "middle"} className="chart-axis">{formatChartDay(daily[i].day, true)}</text>
        ))}
        <g key={`${daily[0].day}:${daily.length}`}>
          <path className="chart-area" d={`M${x(0)} ${base}L${line}L${x(last)} ${base}z`} />
          <path className="chart-line" pathLength="1" d={`M${line}`} />
        </g>
        {at !== null && <line className="chart-hair" x1={x(at)} x2={x(at)} y1={pad.top} y2={base} />}
        <circle className="chart-dot" cx={x(at ?? last)} cy={y(daily[at ?? last].views)} r="5" />
      </svg>
      {shown && at !== null && (
        <div className="chart-tooltip" data-side={at > last / 2 ? "left" : "right"} style={{ left: `${(x(at) / width) * 100}%` }} aria-hidden="true">
          <strong>{number.format(shown.views)} {plural(shown.views, "page view")}</strong>
          <span>{number.format(shown.visitors)} {plural(shown.visitors, "visitor")}</span>
          <span>{number.format(shown.enquiries)} {plural(shown.enquiries, "enquiry", "enquiries")}</span>
          <span>{formatChartDay(shown.day)}</span>
        </div>
      )}
    </div>
  );
}

/** A number that counts up when it first appears; assistive technology and reduced motion get the final value. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || value === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function paint(now) {
      const k = Math.min(1, Math.max(0, (now - start) / 800));
      element.textContent = number.format(Math.round(value * (1 - (1 - k) ** 3)));
      if (k < 1) frame = requestAnimationFrame(paint);
    });
    return () => {
      cancelAnimationFrame(frame);
      element.textContent = number.format(value);
    };
  }, [value]);
  return <><span ref={ref} aria-hidden="true">{number.format(value)}</span><span className="visually-hidden">{number.format(value)}</span></>;
}
