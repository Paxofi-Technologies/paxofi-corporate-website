"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { can, useAdmin } from "@/components/admin/AdminContext";
import { FormStatus } from "@/components/admin/AdminForm";
import { Face } from "@/components/admin/Drawer";
import { NoAccess } from "@/components/admin/StaffShell";
import Tabs from "@/components/admin/Tabs";
import { AdminApiError, ENQUIRY_STATUSES, formatDateTime, statusLabel } from "@/lib/admin-api";

export type EnquirySummary = { id: string; name: string; email: string; company: string | null; excerpt: string; status: string; created_at: string };
type Meta = { page?: number; total?: number; total_pages?: number; counts?: Record<string, number> };

export default function EnquiryInbox() {
  const { user, request, version } = useAdmin();
  const [status, setStatus] = useState("new");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<EnquirySummary[] | null>(null);
  const [meta, setMeta] = useState<Meta>({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!can(user, "enquiries.read")) return;
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), per_page: "25" });
    if (status) params.set("status", status);
    if (query) params.set("q", query);
    request<EnquirySummary[]>(`/enquiries?${params}`)
      .then((result) => {
        if (cancelled) return;
        setRows(result.data);
        setMeta(result.meta as Meta);
        setError("");
      })
      .catch((e) => !cancelled && setError(e instanceof AdminApiError ? e.message : "Enquiries could not be loaded."));
    return () => {
      cancelled = true;
    };
  }, [user, request, status, query, page, version]);

  if (!can(user, "enquiries.read")) return <NoAccess title="Enquiries" />;

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(String(new FormData(event.currentTarget).get("q") ?? "").trim());
    setPage(1);
  }

  const counts = meta.counts ?? {};
  const totalPages = meta.total_pages ?? 1;

  return (
    <>
      <h1 className="admin-title">Enquiries</h1>
      <p className="admin-intro">Messages sent through the contact form. Reply within 2 business days.</p>

      <div className="admin-toolbar">
        <Tabs
          label="Filter by status"
          value={status}
          options={[{ value: "", label: "All" }, ...ENQUIRY_STATUSES.map((s) => ({ ...s, count: counts[s.value] ?? 0 }))]}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
        <form role="search" className="admin-search" onSubmit={search}>
          <label>
            <span className="visually-hidden">Search name, email or company</span>
            <input name="q" type="search" maxLength={100} placeholder="Search name, email or company" defaultValue={query} />
          </label>
          <button className="button button--outline" type="submit">Search</button>
        </form>
      </div>

      <FormStatus state="error" message={error} />

      {rows === null ? (
        <p role="status">Loading enquiries…</p>
      ) : rows.length === 0 ? (
        <p className="admin-empty">No enquiries{status ? ` marked “${statusLabel(status)}”` : ""}{query ? ` matching “${query}”` : ""}.</p>
      ) : (
        <ul className="staff-rows staff-panel" aria-label="Enquiries, newest first" key={`${status}|${query}|${page}`}>
          {rows.map((row) => <EnquiryRow key={row.id} row={row} />)}
        </ul>
      )}

      {totalPages > 1 && (
        <nav className="admin-pager" aria-label="Pages">
          <button type="button" className="button button--outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" className="button button--outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </>
  );
}

export function EnquiryRow({ row }: { row: EnquirySummary }) {
  return (
    <li>
      <Face name={row.name} />
      <div className="staff-rows__text">
        <Link href={`/admin/enquiries/${row.id}`} scroll={false} className="admin-strong-link">{row.name}</Link>
        <span className="staff-rows__who">{row.company || row.email}</span>
        <p>{row.excerpt}</p>
      </div>
      <span className="status-pill" data-status={row.status}>{statusLabel(row.status)}</span>
      <time>{formatDateTime(row.created_at)}</time>
    </li>
  );
}
