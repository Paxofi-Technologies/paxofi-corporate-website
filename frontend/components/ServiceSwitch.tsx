"use client";

import { useEffect, useRef, useState } from "react";

export type ServiceTab = { title: string; text: string; tone: string; art: React.ReactNode };

/**
 * What we do: choosing a service shows its picture. It moves on by itself while
 * on screen, and stops for good as soon as someone uses it (WCAG 2.2.2) or if
 * they prefer reduced motion. Every title and text is always visible.
 */
export default function ServiceSwitch({ services }: { services: ServiceTab[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [taken, setTaken] = useState(false);
  const [seen, setSeen] = useState(false);
  const auto = seen && !taken;

  useEffect(() => {
    if (!box.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!auto) return;
    const timer = window.setTimeout(() => setCurrent((i) => (i + 1) % services.length), 6000);
    return () => window.clearTimeout(timer);
  }, [auto, current, services.length]);

  const take = (i: number) => {
    setTaken(true);
    setCurrent(i);
  };

  return (
    <div className="service-switch" data-auto={auto} ref={box}>
      <div className="service-tabs">
        {services.map(({ title, text }, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === current}
            onClick={() => take(i)}
            onFocus={() => setTaken(true)}
            onPointerEnter={(event) => event.pointerType === "mouse" && take(i)}
          >
            <span className="service-tabs__title">{title}</span>
            <span className="service-tabs__text">{text}</span>
          </button>
        ))}
      </div>
      <div className="service-stage" data-tone={services[current].tone} aria-hidden="true">
        {services.map(({ art }, i) => (
          <div key={i} className="service-stage__picture" data-on={i === current}>{art}</div>
        ))}
      </div>
    </div>
  );
}
