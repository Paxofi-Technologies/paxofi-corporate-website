"use client";

import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { FormStatus } from "@/components/admin/AdminForm";
import ContentTile from "./ContentTile";
import { AdminApiError, PageTextSummary, formatDateTime } from "@/lib/admin-api";

/** The website's pages whose wording can be edited (D-015). */
export default function PageTextList() {
  const { request } = useAdmin();
  const [rows, setRows] = useState<PageTextSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    request<PageTextSummary[]>("/pages")
      .then((result) => !cancelled && setRows(result.data))
      .catch((e) => !cancelled && setError(e instanceof AdminApiError ? e.message : "Pages could not be loaded."));
    return () => {
      cancelled = true;
    };
  }, [request]);

  if (error) return <FormStatus state="error" message={error} />;
  if (rows === null) return <p role="status">Loading…</p>;

  return (
    <ul className="staff-tiles" aria-label="Pages with editable text">
      {rows.map((row) => (
        <ContentTile
          key={row.page}
          href={`/admin/content/pages/${row.page}`}
          title={row.label}
          live
          state={row.published_at ? "Edited" : "Original wording"}
          draft={row.has_draft}
          about={[row.path, row.published_at ? `Published ${formatDateTime(row.published_at)}` : ""]}
        />
      ))}
    </ul>
  );
}
