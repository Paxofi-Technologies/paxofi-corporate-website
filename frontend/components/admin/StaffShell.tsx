"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LogOut, Menu, Search } from "lucide-react";
import { StaffBrand } from "./AdminFrame";
import { can, useAdmin } from "./AdminContext";
import QuickJump from "./QuickJump";
import { STAFF_HOME, staffMenu } from "./staff-nav";
import { AdminApiError, StaffUser, TWO_FACTOR_PATH, adminRequest } from "@/lib/admin-api";
import { initials } from "@/lib/staff-overview";

/** Signed-in chrome (D-009, D-038): checks the session, then shows the menu the role allows. */
export default function StaffShell({ children }: { children: React.ReactNode }) {
  const { apiBase, user, setUser } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const [failure, setFailure] = useState("");
  const [jumping, setJumping] = useState(false);
  // The phone menu remembers the page it was opened on, so it closes on any other page.
  const [menuOn, setMenuOn] = useState<string | null>(null);
  const menuOpen = menuOn === pathname;
  const menuButton = useRef<HTMLButtonElement>(null);
  // Set while signing out, so the cleared user does not trigger a fresh session check.
  const leaving = useRef(false);

  useEffect(() => {
    if (user || leaving.current) return;
    let cancelled = false;
    adminRequest<StaffUser>(apiBase, "/session")
      .then((result) => !cancelled && setUser(result.data))
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof AdminApiError && error.status === 401) {
          const step = error.code === "MFA_REQUIRED" ? "&mfa=1" : "";
          router.replace(`/admin/login?next=${encodeURIComponent(pathname)}${step}`);
        } else {
          setFailure(error instanceof AdminApiError ? error.message : "The staff area could not be loaded.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [apiBase, user, setUser, router, pathname]);

  // Administrators and HR staff set up two-factor sign-in before anything else (D-010, D-019).
  const enrolling = Boolean(user?.two_factor_enrollment_required);
  useEffect(() => {
    if (enrolling && pathname !== TWO_FACTOR_PATH) router.replace(TWO_FACTOR_PATH);
  }, [enrolling, pathname, router]);

  // The inbox was the first page before the overview; staff without it (Human Resources, D-019) are sent on.
  useEffect(() => {
    if (user && !enrolling && pathname === "/admin/enquiries" && !can(user, "enquiries.read")) router.replace(STAFF_HOME);
  }, [user, enrolling, pathname, router]);

  // Ctrl/Cmd K opens the quick search; Escape closes the phone menu.
  const ready = Boolean(user) && !enrolling;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (ready && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        // Not over another open window, such as an enquiry.
        if (!document.querySelector("dialog[open]")) setJumping(true);
      } else if (event.key === "Escape" && menuOpen) {
        setMenuOn(null);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ready, menuOpen]);

  async function signOut() {
    leaving.current = true;
    try {
      await adminRequest(apiBase, "/session", { method: "DELETE" });
    } catch {
      // The cookie may already be gone; signing out locally is still right.
    }
    setUser(null);
    router.replace("/admin/login?signed_out=1");
  }

  return (
    <div className="staff" data-menu={menuOpen}>
      <aside className="staff-side" id="staff-menu">
        <StaffBrand href={enrolling ? TWO_FACTOR_PATH : STAFF_HOME} label="Staff area home" />
        {user && <StaffMenu user={user} pathname={pathname} onChoose={() => setMenuOn(null)} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="staff-side__city" src="/art/city-night.svg" alt="" width={1600} height={600} decoding="async" />
      </aside>
      <div className="staff-veil" onClick={() => setMenuOn(null)} aria-hidden="true" />
      <div className="staff-body">
        <header className="staff-top">
          <button ref={menuButton} type="button" className="staff-icon staff-top__menu" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="staff-menu" onClick={() => setMenuOn(menuOpen ? null : pathname)}>
            <Menu size={22} aria-hidden="true" />
          </button>
          {ready && (
            <button type="button" className="staff-jump" onClick={() => setJumping(true)}>
              <Search size={19} aria-hidden="true" /><span>Go to a page or action</span><kbd aria-hidden="true">Ctrl K</kbd>
            </button>
          )}
          {user && (
            <div className="staff-me">
              <span className="staff-face staff-face--me" aria-hidden="true">{initials(user.display_name)}</span>
              <span className="staff-me__name">{user.display_name}<small>{user.role_label ?? "No role"}</small></span>
              <button type="button" className="staff-icon" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={20} aria-hidden="true" /></button>
            </div>
          )}
        </header>
        <main id="main" tabIndex={-1} className="admin-main">
          {user && (!enrolling || pathname === TWO_FACTOR_PATH) ? (
            children
          ) : user ? (
            <p role="status">Opening two-factor set-up…</p>
          ) : failure ? (
            <>
              <h1 className="admin-title">Staff area unavailable</h1>
              <p role="alert" className="form-status" data-state="error">{failure}</p>
            </>
          ) : (
            <>
              <h1 className="admin-title">Staff area</h1>
              <p role="status">Checking your session…</p>
            </>
          )}
        </main>
      </div>
      {jumping && user && <QuickJump user={user} onClose={() => setJumping(false)} onSignOut={signOut} />}
    </div>
  );
}

/** The menu, with a marker that slides to the open page and counts of what is waiting. */
function StaffMenu({ user, pathname, onChoose }: { user: StaffUser; pathname: string; onChoose: () => void }) {
  const { request, version } = useAdmin();
  const groups = useMemo(() => staffMenu(user), [user]);
  const [counts, setCounts] = useState<{ enquiries?: number; applications?: number }>({});
  const marker = useRef<HTMLSpanElement>(null);
  const nav = useRef<HTMLElement>(null);
  const enrolling = Boolean(user.two_factor_enrollment_required);

  // The counts are a convenience: when they cannot be loaded the menu simply has none.
  useEffect(() => {
    if (enrolling) return;
    let cancelled = false;
    const load = (key: "enquiries" | "applications", path: string, status: string) =>
      request<unknown>(path)
        .then((result) => {
          const all = result.meta.counts as Record<string, number> | undefined;
          if (!cancelled) setCounts((current) => ({ ...current, [key]: all?.[status] ?? 0 }));
        })
        .catch(() => undefined);
    if (can(user, "enquiries.read")) load("enquiries", "/enquiries?per_page=1", "new");
    if (can(user, "recruitment.read")) load("applications", "/applications", "applied");
    return () => {
      cancelled = true;
    };
  }, [user, enrolling, request, version]);

  useLayoutEffect(() => {
    const current = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!marker.current) return;
    // It slides between pages, but starts in place on the first one.
    marker.current.toggleAttribute("data-still", marker.current.hidden);
    marker.current.hidden = !current;
    if (current) marker.current.style.transform = `translateY(${current.offsetTop}px)`;
  }, [pathname, groups]);

  return (
    <nav aria-label="Staff area" className="staff-nav" ref={nav}>
      <span className="staff-nav__marker" ref={marker} hidden />
      {groups.map((group) => (
        <div key={group.heading ?? "first"}>
          {group.heading && <p className="staff-nav__heading">{group.heading}</p>}
          <ul>
            {group.items.map(({ href, label, icon: Icon, count }) => {
              const waiting = count ? counts[count] : undefined;
              return (
                <li key={href}>
                  <Link href={href} aria-current={pathname.startsWith(href) ? "page" : undefined} onClick={onChoose}>
                    <Icon size={20} aria-hidden="true" />{label}
                    {Boolean(waiting) && <span className="staff-nav__count">{waiting}<span className="visually-hidden"> {count === "enquiries" ? "new" : "to acknowledge"}</span></span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Shown in place of a page the signed-in role may not use (the API refuses it too). */
export function NoAccess({ title }: { title: string }) {
  return (
    <>
      <h1 className="admin-title">{title}</h1>
      <p>Your role does not include access to this page. Ask an administrator if you need it.</p>
    </>
  );
}
