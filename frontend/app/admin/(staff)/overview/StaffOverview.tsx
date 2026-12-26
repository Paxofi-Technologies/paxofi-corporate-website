"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { can, useAdmin } from "@/components/admin/AdminContext";
import TrendChart, { CountUp } from "@/components/admin/TrendChart";
import { EnquiryRow, type EnquirySummary } from "../enquiries/EnquiryInbox";
import { AdminApiError, type AnalyticsReport, type ApplicationRow, REVIEW_STATUSES, type ReviewItem, type StageOption } from "@/lib/admin-api";
import { daylight, greeting, plural } from "@/lib/staff-overview";

type Loaded<T> = { data: T; meta: Record<string, unknown> } | { failed: string } | null;
type Draft = { href: string; title: string; kind: string };

/** One API answer; null while it loads. Each panel stands alone, so one failure never empties the page. */
function useApi<T>(path: string | null): Loaded<T> {
  const { request, version } = useAdmin();
  const [result, setResult] = useState<Loaded<T>>(null);
  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    request<T>(path)
      .then((answer) => !cancelled && setResult(answer))
      .catch((e) => !cancelled && setResult({ failed: e instanceof AdminApiError ? e.message : "This could not be loaded." }));
    return () => {
      cancelled = true;
    };
  }, [request, path, version]);
  return result;
}

const ok = <T,>(loaded: Loaded<T>) => (loaded && "data" in loaded ? loaded : null);

/** The first page after signing in (D-038): what is waiting, then the state of each area the role may see. */
export default function StaffOverview() {
  const { user } = useAdmin();
  const enquiries = useApi<EnquirySummary[]>(can(user, "enquiries.read") ? "/enquiries?per_page=4" : null);
  const applications = useApi<ApplicationRow[]>(can(user, "recruitment.read") ? "/applications" : null);
  const analytics = useApi<AnalyticsReport>(can(user, "analytics.read") ? "/analytics?days=30" : null);
  const reviews = useApi<ReviewItem[]>(can(user, "content.edit") ? "/reviews" : null);
  const drafts = useDrafts(can(user, "content.edit"));

  const newEnquiries = (ok(enquiries)?.meta.counts as Record<string, number> | undefined)?.new ?? 0;
  const byStage = (ok(applications)?.meta.counts ?? {}) as Record<string, number>;
  const stages = ((ok(applications)?.meta.stages ?? []) as StageOption[]).filter((s) => !s.closed);
  const toCheck = (ok(reviews)?.data ?? []).filter((item) => item.status === "overdue" || item.status === "due");
  const waiting = [
    { n: newEnquiries, href: "/admin/enquiries", lines: [`new ${plural(newEnquiries, "enquiry", "enquiries")}`, "to answer"] },
    { n: byStage.applied ?? 0, href: "/admin/recruitment", lines: [plural(byStage.applied ?? 0, "application"), "to acknowledge"] },
    { n: toCheck.length, href: "/admin/content?tab=reviews", lines: [`${plural(toCheck.length, "item")} due`, "a review"] },
  ].filter((item) => item.n > 0);
  const asked = [enquiries, applications, reviews];
  const loading = (can(user, "enquiries.read") && !asked[0]) || (can(user, "recruitment.read") && !asked[1]) || (can(user, "content.edit") && !asked[2]);
  const failed = asked.some((answer) => answer && "failed" in answer);
  const most = Math.max(1, ...stages.map((s) => byStage[s.value] ?? 0));

  return (
    <div className="overview">
      <Banner>
        <p className="overview__lead" role="status">
          {loading ? "Checking what needs you…" : waiting.length > 0 ? "Here is what needs you." : failed ? "Some areas could not be checked. Try again in a moment." : "Nothing is waiting for you."}
        </p>
        {waiting.length > 0 && (
          <ul className="overview__waiting">
            {waiting.map((item) => (
              <li key={item.href}><Link href={item.href}><b><CountUp value={item.n} /></b> <span>{item.lines[0]}<br /> {item.lines[1]}</span></Link></li>
            ))}
          </ul>
        )}
      </Banner>

      <div className="overview__grid">
        {can(user, "analytics.read") && (
          <Panel title="Website visits, last 30 days" href="/admin/analytics" link="Open analytics" loaded={analytics} wide>
            {(report) => (
              <>
                <dl className="overview__figures">
                  <div><dt>Page views</dt><dd><CountUp value={report.totals.views} /></dd></div>
                  <div><dt>Visitors</dt><dd><CountUp value={report.totals.visitors} /></dd></div>
                  <div><dt>Enquiries</dt><dd><CountUp value={report.totals.enquiries} /></dd></div>
                </dl>
                <TrendChart daily={report.daily} />
              </>
            )}
          </Panel>
        )}
        {can(user, "recruitment.read") && (
          <Panel title="Applications by stage" href="/admin/recruitment" link="Open board" loaded={applications}>
            {() => (
              <ul className="stage-bars">
                {stages.slice(0, 6).concat(stages.slice(6).filter((s) => byStage[s.value])).map((s) => (
                  <li key={s.value}>
                    <span>{s.label}</span>
                    <span className="stage-bars__track" aria-hidden="true"><i style={{ width: `${((byStage[s.value] ?? 0) / most) * 100}%` }} /></span>
                    <b>{byStage[s.value] ?? 0}</b>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
        {can(user, "enquiries.read") && (
          <Panel title="Latest enquiries" href="/admin/enquiries" link="See all" loaded={enquiries} wide>
            {(rows) => rows.length === 0 ? <p>No enquiries yet.</p> : <ul className="staff-rows">{rows.slice(0, 4).map((row) => <EnquiryRow key={row.id} row={row} />)}</ul>}
          </Panel>
        )}
        {can(user, "content.edit") && (
          <Panel title="Website content" href="/admin/content" link="Open content" loaded={reviews}>
            {() => drafts.length + toCheck.length === 0 ? <p>No drafts are waiting and nothing is due a review.</p> : (
              <ul className="staff-rows">
                {drafts.slice(0, 4).map((draft) => (
                  <li key={draft.href}>
                    <div className="staff-rows__text"><Link className="admin-strong-link" href={draft.href}>{draft.title}</Link><p>{draft.kind}</p></div>
                    <span className="status-pill" data-status="waiting">Draft waiting</span>
                  </li>
                ))}
                {toCheck.slice(0, Math.max(2, 5 - drafts.length)).map((item) => (
                  <li key={`${item.type}:${item.key}`}>
                    <div className="staff-rows__text"><Link className="admin-strong-link" href="/admin/content?tab=reviews">{item.title}</Link><p>{item.type_label}</p></div>
                    <span className="status-pill" data-status={REVIEW_STATUSES[item.status].pill}>{REVIEW_STATUSES[item.status].label}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}

/** Unpublished changes in every collection. A collection that cannot be read is left out: Content shows its own errors. */
function useDrafts(allowed: boolean): Draft[] {
  const { request, version } = useAdmin();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    type Item = { id?: string; page?: string; name?: string; title?: string; label?: string; has_draft: boolean };
    const sources = [["products", "Product"], ["services", "Service"], ["industries", "Industry"], ["articles", "Article"], ["pages", "Page text"]] as const;
    Promise.all(sources.map(([key, kind]) =>
      request<Item[]>(key === "articles" || key === "pages" ? `/${key}` : `/catalog/${key}`)
        .then(({ data }) => data.filter((item) => item.has_draft).map((item) => ({ href: `/admin/content/${key}/${item.id ?? item.page}`, title: item.name ?? item.title ?? item.label ?? "", kind })))
        .catch(() => [] as Draft[]),
    )).then((found) => !cancelled && setDrafts(found.flat()));
    return () => {
      cancelled = true;
    };
  }, [request, allowed, version]);
  return drafts;
}

/** The greeting on the waterfront city, whose light follows the time of day. */
function Banner({ children }: { children: React.ReactNode }) {
  const { user, scene } = useAdmin();
  const city = useRef<HTMLDivElement>(null);
  const [now] = useState(() => new Date());
  useEffect(() => {
    // Set after the first paint, so the light glides from dawn to the present hour (admin.css).
    const frame = requestAnimationFrame(() => city.current?.style.setProperty("--d", String(daylight(now.getHours()))));
    return () => cancelAnimationFrame(frame);
  }, [now]);
  return (
    <section className="overview__banner">
      <div className="site staff-city" ref={city} aria-hidden="true">{scene}</div>
      <div className="overview__words">
        <h1>{greeting(now.getHours())}, {user?.display_name.split(" ")[0]}</h1>
        <p>{new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(now)}</p>
        {children}
      </div>
    </section>
  );
}

function Panel<T>({ title, href, link, loaded, wide, children }: { title: string; href: string; link: string; loaded: Loaded<T>; wide?: boolean; children: (data: T) => React.ReactNode }) {
  return (
    <section className="staff-panel" data-wide={wide} aria-label={title}>
      <div className="staff-panel__head">
        <h2>{title}</h2>
        <Link href={href}>{link} <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
      {loaded === null ? <p role="status">Loading…</p> : "failed" in loaded ? <p className="form-status" data-state="error">{loaded.failed}</p> : children(loaded.data)}
    </section>
  );
}
