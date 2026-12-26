"use client";

import { useLayoutEffect, useRef } from "react";

type Option<T extends string | number> = { value: T; label: string; count?: number };

/** A row of filter buttons with a marker that slides to the pressed one (D-038). */
export default function Tabs<T extends string | number>({ label, options, value, onChange }: { label: string; options: Option<T>[]; value: T; onChange: (value: T) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = row.current;
    if (!element) return;
    const place = () => {
      const pressed = element.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!marker.current || !pressed) return;
      marker.current.style.width = `${pressed.offsetWidth}px`;
      marker.current.style.transform = `translateX(${pressed.offsetLeft}px)`;
    };
    place();
    const observer = new ResizeObserver(place);
    for (const child of element.children) if (child !== marker.current) observer.observe(child);
    return () => observer.disconnect();
  }, [value, options]);
  return (
    <div className="admin-tabs" role="group" aria-label={label} ref={row}>
      <span className="admin-tabs__marker" ref={marker} aria-hidden="true" />
      {options.map((option) => (
        <button key={option.value} type="button" className="admin-tab" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
          {option.label}
          {option.count !== undefined && <span className="admin-count">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}
