"use client";

import { useEffect, useRef } from "react";

/**
 * The home page's opening scene: the city moves from night to morning, first by
 * itself (CSS) and then with the scroll. This only sets --s (0–1); the colours
 * are in app/site.css, so the scene is complete without JavaScript.
 */
export default function HomeHero({ scene, children }: { scene: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const hero = ref.current;
    if (!hero) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const run = hero.offsetHeight - window.innerHeight;
      const passed = window.scrollY - hero.offsetTop;
      if (passed > hero.offsetHeight) return;
      hero.style.setProperty("--s", run > 40 ? Math.min(1, Math.max(0, passed / run)).toFixed(3) : "0.4");
    };
    const request = () => {
      frame ||= requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);
  return (
    <section className="hero" ref={ref}>
      <div className="hero-pin">
        {scene}
        <div className="container hero-copy">{children}</div>
      </div>
    </section>
  );
}
