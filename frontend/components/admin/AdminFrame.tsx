"use client";

import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { useAdmin } from "./AdminContext";

/** The Paxofi mark and "Staff area" (D-038). The spoken name is the visible text, then where the link goes. */
export function StaffBrand({ href, to }: { href: string; to: string }) {
  return (
    <Link href={href} className="staff-brand">
      <LogoMark size={42} />
      <span><b>Paxofi</b> <small>Staff area</small></span>
      <span className="visually-hidden">: {to}</span>
    </Link>
  );
}

/** The signed-out screens (sign in, code, first-time setup, password reset): the city beside the form. */
export function AdminFrame({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  const { scene } = useAdmin();
  return (
    <div className="signin">
      <div className="signin__view" aria-hidden="true">
        <div className="site staff-city">{scene}</div>
        <p><span>People.</span> <span>Products.</span> <span>Possibilities.</span></p>
      </div>
      <main id="main" tabIndex={-1} className="signin__door">
        <StaffBrand href="/" to="go to the website" />
        <h1 className="admin-title">{title}</h1>
        {intro && <p className="admin-intro">{intro}</p>}
        {children}
      </main>
    </div>
  );
}
