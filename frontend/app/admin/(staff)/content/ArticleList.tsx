"use client";

import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { FormStatus } from "@/components/admin/AdminForm";
import ContentTile from "./ContentTile";
import { AdminApiError, type ArticleAdminSummary, formatDateTime } from "@/lib/admin-api";

const STATE_LABELS = { draft: "Not published", published: "On the website", hidden: "Hidden" } as const;

/** News & Insights articles, newest change first (D-021). */
export default function ArticleList() {
  const { request } = useAdmin();
  const [rows, setRows] = useState<ArticleAdminSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    request<ArticleAdminSummary[]>("/articles")
      .then((result) => !cancelled && setRows(result.data))
      .catch((e) => !cancelled && setError(e instanceof AdminApiError ? e.message : "Articles could not be loaded."));
    return () => {
      cancelled = true;
    };
  }, [request]);

  if (error) return <FormStatus state="error" message={error} />;
  if (rows === null) return <p role="status">Loading…</p>;
  if (rows.length === 0) return <p className="admin-empty">No articles yet. Use <strong>Write an article</strong> to start one.</p>;
  return (
    <ul className="staff-tiles" aria-label="Articles, most recently changed first">
      {rows.map((row) => (
        <ContentTile
          key={row.id}
          href={`/admin/content/articles/${row.id}`}
          title={row.title}
          live={row.state === "published"}
          state={STATE_LABELS[row.state]}
          draft={row.has_draft}
          about={[row.path, row.published_at ? `Published ${formatDateTime(row.published_at)}` : "", `Changed ${formatDateTime(row.updated_at)}`]}
        />
      ))}
    </ul>
  );
}
