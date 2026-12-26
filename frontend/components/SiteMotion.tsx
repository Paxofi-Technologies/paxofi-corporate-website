"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const ENTER = [".section-head", ".value-panel", ".phase", ".sector", ".icon-card", ".timeline > li", ".journey > li", ".steps--4 > li", ".process > li", ".fact", ".feature-panel", ".fellowship__text", ".article-card", ".resource-item", ".role-card", ".role-facts > li"].join(",");

/**
 * Entrances and resting illustrations for the public site (D-036). Content is
 * always visible: an entrance only slides a block into place, so nothing is
 * lost without JavaScript or when reduced motion is on (app/site.css).
 */
export default function SiteMotion() {
  const pathname = usePathname();
  useEffect(() => {
    const enter = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-entering");
        enter.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -4% 0px" });
    for (const element of document.querySelectorAll<HTMLElement>(ENTER)) {
      if (!element.closest(".site main")) continue;
      element.style.setProperty("--k", String([...(element.parentElement?.children ?? [])].indexOf(element) % 5));
      enter.observe(element);
    }
    // Looping pictures stop while they are off screen.
    const rest = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("is-resting", !entry.isIntersecting);
    }, { rootMargin: "80px" });
    for (const section of document.querySelectorAll(".site main section")) rest.observe(section);
    return () => {
      enter.disconnect();
      rest.disconnect();
    };
  }, [pathname]);
  return null;
}
