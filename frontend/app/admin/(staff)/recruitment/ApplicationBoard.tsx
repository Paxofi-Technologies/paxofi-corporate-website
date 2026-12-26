"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, Star } from "lucide-react";
import { can, useAdmin } from "@/components/admin/AdminContext";
import { FormStatus } from "@/components/admin/AdminForm";
import Drawer, { Face } from "@/components/admin/Drawer";
import { AdminApiError, type ApplicationDetail, type ApplicationRow, type StageOption, formatDateTime, formatDay } from "@/lib/admin-api";

/** The stages always on the board; later ones join it once somebody has reached them. */
const ALWAYS = ["applied", "screening", "shortlisted", "assessment", "interview", "selected"];

type Props = { stages: StageOption[]; counts: Record<string, number>; role: string; query: string; onSeeAll: (stage: string) => void };

/** Applications as cards under each open stage (D-038). Closed stages are in the list. */
export default function ApplicationBoard({ stages, counts, role, query, onSeeAll }: Props) {
  const { user, request, version } = useAdmin();
  const [lanes, setLanes] = useState<Record<string, { rows: ApplicationRow[]; total: number }>>({});
  const [error, setError] = useState("");
  const [open, setOpen] = useState<ApplicationRow | null>(null);
  const [moved, setMoved] = useState("");
  const shown = stages.filter((s) => !s.closed && (ALWAYS.includes(s.value) || (counts[s.value] ?? 0) > 0));
  // Only stages with somebody in them are asked for.
  const filled = shown.filter((s) => (counts[s.value] ?? 0) > 0).map((s) => s.value).join(",");

  useEffect(() => {
    let cancelled = false;
    Promise.all((filled ? filled.split(",") : []).map(async (stage) => {
      const params = new URLSearchParams({ stage, page: "1" });
      if (role) params.set("role", role);
      if (query) params.set("q", query);
      const result = await request<ApplicationRow[]>(`/applications?${params}`);
      return [stage, { rows: result.data, total: typeof result.meta.total === "number" ? result.meta.total : result.data.length }] as const;
    }))
      .then((loaded) => {
        if (cancelled) return;
        setLanes(Object.fromEntries(loaded));
        setError("");
      })
      .catch((e) => !cancelled && setError(e instanceof AdminApiError ? e.message : "The board could not be loaded."));
    return () => {
      cancelled = true;
    };
  }, [request, filled, role, query, version]);

  return (
    <>
      <FormStatus state="error" message={error} />
      <div className="board" tabIndex={0} role="region" aria-label="Applications by stage">
        {shown.map((stage) => {
          const lane = lanes[stage.value] ?? { rows: [], total: 0 };
          return (
            <section key={stage.value} className="board__lane" aria-labelledby={`lane-${stage.value}`}>
              <h2 id={`lane-${stage.value}`}>{stage.label} <span>{lane.total}</span></h2>
              <ul>
                {lane.rows.map((row) => (
                  <li key={row.id} className="board__card" data-moved={moved === row.id}>
                    <button type="button" onClick={() => setOpen(row)}><Face name={row.full_name} />{row.full_name}</button>
                    <p>{row.role_title}{row.is_test ? " (test)" : ""}</p>
                    <p className="board__foot">
                      <span>{row.cohort ?? `PIF ${row.engagement_label}`}</span>
                      <span>{score(row) ? <><Star size={15} aria-hidden="true" /> {score(row)}</> : <><Clock size={15} aria-hidden="true" /> {formatDay(row.created_at)}</>}</span>
                    </p>
                  </li>
                ))}
              </ul>
              {lane.total > lane.rows.length && <button type="button" className="admin-link-button" onClick={() => onSeeAll(stage.value)}>See all {lane.total} in the list</button>}
            </section>
          );
        })}
      </div>
      {open && <QuickLook row={open} stages={shown} manage={can(user, "recruitment.manage")} onMoved={() => setMoved(open.id)} onClose={() => setOpen(null)} />}
    </>
  );
}

function score(row: ApplicationRow): string {
  if (row.interview_total !== null) return row.engagement_type === "volunteer" ? `Conversation ${row.interview_total}/25` : `Interview ${row.interview_total}/35`;
  return row.evidence_total !== null ? `Evidence ${row.evidence_total}/35` : "";
}

/** The main facts and the stage. Scores, emails, notes and closing are on the full application. */
function QuickLook({ row, stages, manage, onMoved, onClose }: { row: ApplicationRow; stages: StageOption[]; manage: boolean; onMoved: () => void; onClose: () => void }) {
  const { request, changed } = useAdmin();
  const [stage, setStage] = useState(row.stage);
  const [busy, setBusy] = useState("");
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const at = stages.findIndex((s) => s.value === stage);

  async function move(to: StageOption) {
    setBusy(to.value);
    setSaved("");
    setError("");
    try {
      const result = await request<ApplicationDetail>(`/applications/${encodeURIComponent(row.id)}`, { method: "PATCH", body: { stage: to.value } });
      setStage(result.data.stage);
      setSaved(`Moved to “${result.data.stage_label}”.`);
      onMoved();
      changed();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : "The stage could not be changed.");
    } finally {
      setBusy("");
    }
  }

  return (
    <Drawer title={row.full_name} about={`${row.role_title}, PIF ${row.engagement_label}`} name={row.full_name} onClose={onClose}>
      <section aria-labelledby="stage-heading">
        <h3 id="stage-heading">Stage: {stages[at]?.label ?? row.stage_label}</h3>
        <div className="stage-steps" aria-hidden="true">{stages.map((s, i) => <i key={s.value} data-on={i <= at} />)}</div>
        {manage && (
          <div className="staff-choices" role="group" aria-label="Move to stage">
            {stages.map((s) => (
              <button key={s.value} type="button" aria-pressed={s.value === stage} disabled={busy !== ""} onClick={() => s.value !== stage && move(s)}>
                {busy === s.value ? "Saving…" : s.label}
              </button>
            ))}
          </div>
        )}
        <FormStatus state="success" message={saved} />
        <FormStatus state="error" message={error} />
      </section>
      <dl className="admin-dl">
        <dt>Reference</dt><dd>{row.reference}</dd>
        <dt>Email</dt><dd><a href={`mailto:${row.email}`}>{row.email}</a></dd>
        <dt>Cohort</dt><dd>{row.cohort ?? "—"}</dd>
        <dt>Received</dt><dd>{formatDateTime(row.created_at)}</dd>
        <dt>Latest score</dt><dd>{score(row) || "Not scored yet"}</dd>
        <dt>CV</dt><dd>{row.has_cv ? "Uploaded" : "No CV (links only)"}</dd>
      </dl>
      <Link className="button button--primary" href={`/admin/recruitment/${row.id}`}>Open the full application <ArrowRight size={18} aria-hidden="true" /></Link>
      <p className="form-note">Scores, emails, the CV, notes and closing an application are on the full page.</p>
    </Drawer>
  );
}
