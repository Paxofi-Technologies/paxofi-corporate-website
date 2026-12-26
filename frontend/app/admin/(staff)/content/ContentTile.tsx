import Link from "next/link";
import { PenLine } from "lucide-react";

/** One product, service, industry, article or page in the Content lists (D-038). The whole card opens it. */
export default function ContentTile({ href, title, live, state, draft, about }: { href: string; title: string; live: boolean; state: string; draft: boolean; about: string[] }) {
  return (
    <li className="staff-tile">
      <span className="staff-tile__pills">
        <span className="status-pill" data-status={live ? "active" : "draft"}>{state}</span>
        {draft && <span className="status-pill" data-status="waiting">Unpublished changes</span>}
      </span>
      <h2><Link href={href}>{title}</Link></h2>
      {about.filter(Boolean).map((line) => <p key={line}>{line}</p>)}
      <span className="staff-tile__edit" aria-hidden="true"><PenLine size={18} /> Edit</span>
    </li>
  );
}
