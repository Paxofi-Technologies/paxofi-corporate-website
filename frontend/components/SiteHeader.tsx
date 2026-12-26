"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { type PageCopy, type SiteLink, defaultCopy, siteLinks } from "@/lib/page-copy";

function isCurrent(pathname: string, href: string): boolean {
  // A link to a section of a page (/#roles) is never "the current page".
  if (!href.startsWith("/") || href.includes("#")) return false;
  const path = href.split(/[?#]/)[0];
  return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`);
}

/** A page on this site, or another site (opened normally, without passing on this page's address). */
function MenuLink({ href, current, className, onClick, children }: { href: string; current: boolean; className?: string; onClick: () => void; children: React.ReactNode }) {
  if (!href.startsWith("/")) {
    return <a href={href} className={className} rel="noopener" onClick={onClick}>{children}</a>;
  }
  return <Link href={href} className={className} aria-current={current ? "page" : undefined} onClick={onClick}>{children}</Link>;
}

/** The main menu; its links and button come from the staff area (Content → Page text → Menu and footer, D-015). */
export default function SiteHeader({ copy = defaultCopy("site") }: { copy?: PageCopy }) {
  return <HeaderBar {...siteLinks(copy)} brandLabel="Paxofi Technologies — home" />;
}

/** The floating bar both public sites use; careers.paxofi.com adds its badge and its own links (D-037). */
export function HeaderBar({ menu, button, brandLabel, badge, navLabel = "Main" }: { menu: SiteLink[]; button: SiteLink; brandLabel: string; badge?: string; navLabel?: string }) {
  const pathname = usePathname() ?? "/";
  // The menu remembers the page it was opened on, so it is closed on any other
  // page: navigating (by link or browser back/forward) closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const close = () => setOpenOn(null);

  // Over a coloured hero the bar is see-through; once the page scrolls it becomes solid.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Escape closes the menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenOn(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-header" data-solid={scrolled || open}>
      <div className="container nav">
        <Link href="/" className="brand" aria-label={brandLabel}>
          <Logo />
          {badge && <span className="careers-badge">{badge}</span>}
        </Link>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="primary-nav"
          onClick={() => setOpenOn(open ? null : pathname)}
        >
          <span className="menu-icon" aria-hidden="true" />
          <span className="visually-hidden">{open ? "Close menu" : "Open menu"}</span>
        </button>
        <nav id="primary-nav" aria-label={navLabel} data-open={open}>
          {menu.map(({ href, label }) => (
            <MenuLink key={`${href}|${label}`} href={href} current={isCurrent(pathname, href)} onClick={close}>
              {label}
            </MenuLink>
          ))}
          <MenuLink href={button.href} className="nav-cta" current={isCurrent(pathname, button.href)} onClick={close}>
            {button.label}
          </MenuLink>
        </nav>
      </div>
    </header>
  );
}
