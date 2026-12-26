"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { can, useAdmin } from "@/components/admin/AdminContext";
import { FormStatus } from "@/components/admin/AdminForm";
import { NoAccess } from "@/components/admin/StaffShell";
import Tabs from "@/components/admin/Tabs";
import ArticleList from "./ArticleList";
import ContentTile from "./ContentTile";
import PageTextList from "./PageTextList";
import RedirectList from "./RedirectList";
import ReviewList from "./ReviewList";
import { AdminApiError, CATALOG_KINDS, CatalogKind, CatalogSummary, formatDateTime } from "@/lib/admin-api";
import { PRODUCT_STATUSES, isProductStatus } from "@/lib/catalog";

type Tab = CatalogKind | "pages" | "articles" | "reviews" | "redirects";
const OTHER_TABS = ["pages", "articles", "reviews", "redirects"] as const;
const isOther = (tab: Tab): tab is (typeof OTHER_TABS)[number] => (OTHER_TABS as readonly string[]).includes(tab);

const TABS: { value: Tab; label: string }[] = [
  ...CATALOG_KINDS,
  { value: "articles", label: "Articles" },
  { value: "pages", label: "Page text" },
  { value: "reviews", label: "Reviews" },
  { value: "redirects", label: "Redirects" },
];

/** Products and services on the website (D-011) and the wording of each page (D-015). */
export default function ContentList() {
  const { user, request } = useAdmin();
  const initialTab = useSearchParams().get("tab");
  const [tab, setTab] = useState<Tab>(
    initialTab === "services" || initialTab === "industries" || (OTHER_TABS as readonly (string | null)[]).includes(initialTab) ? (initialTab as Tab) : "products",
  );
  const kind: CatalogKind = isOther(tab) ? "products" : tab;
  const [rows, setRows] = useState<CatalogSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!can(user, "content.edit") || isOther(tab)) return;
    let cancelled = false;
    request<CatalogSummary[]>(`/catalog/${kind}`)
      .then((result) => {
        if (cancelled) return;
        setRows(result.data);
        setError("");
      })
      .catch((e) => !cancelled && setError(e instanceof AdminApiError ? e.message : "Content could not be loaded."));
    return () => {
      cancelled = true;
    };
  }, [user, request, kind, tab]);

  if (!can(user, "content.edit")) return <NoAccess title="Content" />;
  const current = CATALOG_KINDS.find((k) => k.value === kind)!;

  return (
    <>
      <h1 className="admin-title">Content</h1>
      <p className="admin-intro">
        The products, services and industries shown on the website, News &amp; Insights articles, and the wording of each page. Changes are saved as drafts and appear on the
        site only when an administrator publishes them. <strong>Reviews</strong> shows when each item is next due a check; <strong>Redirects</strong> keeps old addresses working.
      </p>
      <div className="admin-toolbar">
        <Tabs
          label="Collection"
          value={tab}
          options={TABS}
          onChange={(value) => {
            setRows(null);
            setTab(value);
          }}
        />
        {tab === "articles" ? (
          <Link className="button button--primary" href="/admin/content/articles/new">Write an article</Link>
        ) : !isOther(tab) && (
          <Link className="button button--primary" href={`/admin/content/${kind}/new`}>
            Add {current.a}
          </Link>
        )}
      </div>
      <FormStatus state="error" message={error} />
      {tab === "pages" ? (
        <PageTextList />
      ) : tab === "reviews" ? (
        <ReviewList />
      ) : tab === "redirects" ? (
        <RedirectList />
      ) : tab === "articles" ? (
        <ArticleList />
      ) : rows === null ? (
        <p role="status">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="admin-empty">No {current.label.toLowerCase()} yet.</p>
      ) : (
        <ul className="staff-tiles" aria-label={`${current.label} in display order`} key={kind}>
          {rows.map((row) => (
            <ContentTile
              key={row.id}
              href={`/admin/content/${kind}/${row.id}`}
              title={row.name}
              live={row.visible}
              state={row.visible ? "Shown" : "Hidden"}
              draft={row.has_draft}
              about={[kind === "products" && isProductStatus(row.status) ? PRODUCT_STATUSES[row.status] : "", `Position ${row.sort_order}`, row.updated_at ? `Changed ${formatDateTime(row.updated_at)}` : ""]}
            />
          ))}
        </ul>
      )}
    </>
  );
}
