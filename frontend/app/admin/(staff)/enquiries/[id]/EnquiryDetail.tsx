"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Reply } from "lucide-react";
import { can, useAdmin } from "@/components/admin/AdminContext";
import { FormStatus } from "@/components/admin/AdminForm";
import Drawer from "@/components/admin/Drawer";
import { AdminApiError, ENQUIRY_STATUSES, formatDateTime, statusLabel } from "@/lib/admin-api";

type Enquiry = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  message: string;
  status: string;
  source_ip: string | null;
  user_agent: string | null;
  request_id: string | null;
  created_at: string;
};

export default function EnquiryDetail({ id }: { id: string }) {
  const { user, request, changed } = useAdmin();
  const router = useRouter();
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (!can(user, "enquiries.read")) return;
    let cancelled = false;
    request<Enquiry>(`/enquiries/${encodeURIComponent(id)}`)
      .then((result) => !cancelled && setEnquiry(result.data))
      .catch((e) => !cancelled && setError(e instanceof AdminApiError ? e.message : "The enquiry could not be loaded."));
    return () => {
      cancelled = true;
    };
  }, [user, request, id]);

  // Without access the inbox behind says so.
  if (!can(user, "enquiries.read")) return null;

  async function updateStatus(status: string) {
    setBusy(status);
    setError("");
    setSaved("");
    try {
      const result = await request<Enquiry>(`/enquiries/${encodeURIComponent(id)}`, { method: "PATCH", body: { status } });
      setEnquiry(result.data);
      setSaved(`Status changed to “${statusLabel(result.data.status)}”.`);
      changed();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : "The status could not be changed.");
    } finally {
      setBusy("");
    }
  }

  const close = () => router.push("/admin/enquiries", { scroll: false });
  if (!enquiry) {
    return (
      <Drawer title="Enquiry" onClose={close}>
        {error ? <FormStatus state="error" message={error} /> : <p role="status">Loading enquiry…</p>}
      </Drawer>
    );
  }

  const subject = encodeURIComponent("Re: your enquiry to Paxofi Technologies");

  return (
    <Drawer title={`Enquiry from ${enquiry.name}`} about={enquiry.company} name={enquiry.name} onClose={close}>
      <p className="admin-message drawer__message">{enquiry.message}</p>
      <a className="button button--primary" href={`mailto:${enquiry.email}?subject=${subject}`}><Reply size={19} aria-hidden="true" /> Reply by email</a>
      <section aria-labelledby="status-heading">
        <h3 id="status-heading">Status</h3>
        {can(user, "enquiries.update") ? (
          <div className="staff-choices" role="group" aria-labelledby="status-heading">
            {ENQUIRY_STATUSES.map((s) => (
              <button key={s.value} type="button" aria-pressed={enquiry.status === s.value} disabled={busy !== ""} onClick={() => enquiry.status !== s.value && updateStatus(s.value)}>
                {busy === s.value ? "Saving…" : s.label}
              </button>
            ))}
          </div>
        ) : <p><span className="status-pill" data-status={enquiry.status}>{statusLabel(enquiry.status)}</span></p>}
        <FormStatus state="success" message={saved} />
        <FormStatus state="error" message={error} />
      </section>
      <section aria-labelledby="details-heading">
        <h3 id="details-heading">Details</h3>
        <dl className="admin-dl">
          <dt>Email</dt><dd><a href={`mailto:${enquiry.email}`}>{enquiry.email}</a></dd>
          <dt>Company</dt><dd>{enquiry.company || "—"}</dd>
          <dt>Received</dt><dd>{formatDateTime(enquiry.created_at)}</dd>
          <dt>Reference</dt><dd className="admin-mono">{enquiry.request_id || "—"}</dd>
          <dt>IP address</dt><dd className="admin-mono">{enquiry.source_ip || "Cleared after 90 days"}</dd>
          <dt>Browser</dt><dd className="admin-small">{enquiry.user_agent || "—"}</dd>
        </dl>
      </section>
    </Drawer>
  );
}
