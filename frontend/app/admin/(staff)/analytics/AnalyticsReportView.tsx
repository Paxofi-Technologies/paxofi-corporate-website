"use client";

import { useEffect, useState } from "react";
import { can, useAdmin } from "@/components/admin/AdminContext";
import { FormStatus } from "@/components/admin/AdminForm";
import { NoAccess } from "@/components/admin/StaffShell";
import Tabs from "@/components/admin/Tabs";
import TrendChart, { CountUp, formatChartDay } from "@/components/admin/TrendChart";
import { AdminApiError, AnalyticsReport } from "@/lib/admin-api";

const RANGES = [7, 30, 90];
const DEVICE_LABELS: Record<string, string> = { phone: "Phone", tablet: "Tablet", desktop: "Desktop", unknown: "Unknown" };
const number = new Intl.NumberFormat("en-GB");

/** Visitor analytics for staff (D-014): cookieless daily totals. */
export default function AnalyticsReportView() {
  const { user, request } = useAdmin();
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!can(user, "analytics.read")) return;
    let cancelled = false;
    request<AnalyticsReport>(`/analytics?days=${days}`)
      .then((result) => {
        if (cancelled) return;
        setReport(result.data);
        setError("");
      })
      .catch((e) => !cancelled && setError(e instanceof AdminApiError ? e.message : "Analytics could not be loaded."));
    return () => {
      cancelled = true;
    };
  }, [user, request, days]);

  if (!can(user, "analytics.read")) return <NoAccess title="Analytics" />;

  return (
    <>
      <h1 className="admin-title">Analytics</h1>
      <p className="admin-intro">
        Visits to the public website, counted without cookies or personal data. Visitors who ask not to be tracked, and known bots, are
        not counted, so the figures are a close estimate.
      </p>
      <div className="admin-toolbar">
        <Tabs label="Period" value={days} options={RANGES.map((range) => ({ value: range, label: `Last ${range} days` }))} onChange={setDays} />
      </div>
      <FormStatus state="error" message={error} />
      {!report && !error && <p role="status">Loading…</p>}
      {report && (
        <>
          <dl className="stat-tiles">
            <div className="stat-tile">
              <dt>Page views</dt>
              <dd><CountUp value={report.totals.views} /></dd>
            </div>
            <div className="stat-tile">
              <dt>Visitors</dt>
              <dd><CountUp value={report.totals.visitors} /></dd>
              <dd className="admin-sub">Unique per day, added up</dd>
            </div>
            <div className="stat-tile">
              <dt>Enquiries</dt>
              <dd><CountUp value={report.totals.enquiries} /></dd>
              <dd className="admin-sub">Spam not counted</dd>
            </div>
          </dl>

          <section className="form-card admin-panel-gap" aria-labelledby="daily-heading">
            <h2 id="daily-heading">Page views per day</h2>
            <TrendChart daily={report.daily} />
            <details className="chart-table">
              <summary>Show as a table</summary>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Day</th>
                      <th scope="col">Page views</th>
                      <th scope="col">Visitors</th>
                      <th scope="col">Enquiries</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...report.daily].reverse().map((d) => (
                      <tr key={d.day}>
                        <td>{formatChartDay(d.day)}</td>
                        <td>{number.format(d.views)}</td>
                        <td>{number.format(d.visitors)}</td>
                        <td>{number.format(d.enquiries)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>

          <div className="analytics-grid admin-panel-gap">
            <RankTable
              title="Pages"
              rows={report.pages.map((p) => ({ label: pageLabel(p.path), value: p.views, extra: p.visitors }))}
              valueLabel="Views"
              extraLabel="Visitors"
              empty="No visits in this period."
            />
            <RankTable
              title="Where visitors came from"
              rows={report.sources.map((s) => ({ label: s.source === "(direct)" ? "Direct or unknown" : s.source, value: s.views }))}
              valueLabel="Visits"
              empty="No visits in this period."
            />
            <RankTable
              title="Devices"
              rows={report.devices.map((d) => ({ label: DEVICE_LABELS[d.device] ?? d.device, value: d.views }))}
              valueLabel="Views"
              empty="No visits in this period."
            />
          </div>
        </>
      )}
    </>
  );
}

export function RankTable({
  title,
  rows,
  valueLabel,
  extraLabel,
  empty,
}: {
  title: string;
  rows: { label: string; value: number; extra?: number }[];
  valueLabel: string;
  extraLabel?: string;
  empty: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="form-card" aria-label={title}>
      <h2>{title}</h2>
      {rows.length === 0 ? (
        <p className="form-note">{empty}</p>
      ) : (
        <table className="rank-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="visually-hidden">{title}</span>
              </th>
              <th scope="col">{valueLabel}</th>
              {extraLabel && <th scope="col">{extraLabel}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">
                  <span className="rank-bar" style={{ width: `${(row.value / max) * 100}%` }} aria-hidden="true" />
                  <span className="rank-label">{row.label}</span>
                </th>
                <td>{number.format(row.value)}</td>
                {extraLabel && <td>{number.format(row.extra ?? 0)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

const PAGE_NAMES: Record<string, string> = {
  "/": "Home",
  "/about": "About",
  "/services": "Services",
  "/products": "Products",
  "/careers": "Careers",
  "/contact": "Contact",
  "/privacy": "Privacy",
  "/terms": "Terms",
  "/insights": "News & Insights",
  "/industries": "Industries",
  "/resources": "Resources",
  "(other)": "Other pages",
};

function pageLabel(path: string): string {
  return PAGE_NAMES[path] ?? path;
}
