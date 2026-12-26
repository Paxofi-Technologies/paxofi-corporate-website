"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarCheck, FilePen, LogOut, type LucideIcon, Search, Upload } from "lucide-react";
import { can } from "./AdminContext";
import { staffMenu } from "./staff-nav";
import type { StaffUser } from "@/lib/admin-api";

type Hit = { label: string; icon: LucideIcon; go: () => void };

/** Ctrl/Cmd K: type part of a page or action, then Enter (D-038). Lists only what the role may use. */
export default function QuickJump({ user, onClose, onSignOut }: { user: StaffUser; onClose: () => void; onSignOut: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const all = useMemo<Hit[]>(() => {
    const to = (href: string) => () => router.push(href);
    return [
      ...staffMenu(user).flatMap((group) => group.items).map((item) => ({ label: item.label, icon: item.icon, go: to(item.href) })),
      ...(can(user, "content.edit") ? [
        { label: "Write an article", icon: FilePen, go: to("/admin/content/articles/new") },
        { label: "Check review dates", icon: CalendarCheck, go: to("/admin/content?tab=reviews") },
        { label: "Upload a picture or document", icon: Upload, go: to("/admin/media") },
      ] : []),
      { label: "Sign out", icon: LogOut, go: onSignOut },
    ];
  }, [user, router, onSignOut]);
  const hits = all.filter((hit) => hit.label.toLowerCase().includes(text.trim().toLowerCase()));
  const chosen = Math.min(at, hits.length - 1);

  const run = (hit: Hit | undefined) => {
    if (!hit) return;
    dialog.current?.close();
    hit.go();
  };

  return (
    <dialog ref={dialog} className="staff-find" aria-label="Go to a page or action" onClose={onClose} onClick={(event) => event.target === dialog.current && dialog.current?.close()}>
      <div className="staff-find__box">
        <Search size={20} aria-hidden="true" />
        <input
          type="text"
          role="combobox"
          aria-label="Page or action"
          aria-expanded="true"
          aria-controls="staff-find-list"
          aria-activedescendant={hits.length ? `staff-find-${chosen}` : undefined}
          placeholder="Type a page or action"
          autoComplete="off"
          autoFocus
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setAt(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (hits.length) setAt((chosen + (event.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
            } else if (event.key === "Enter") {
              event.preventDefault();
              run(hits[chosen]);
            }
          }}
        />
      </div>
      <ul id="staff-find-list" role="listbox" aria-label="Pages and actions">
        {hits.map((hit, i) => (
          <li key={hit.label} id={`staff-find-${i}`} role="option" aria-selected={i === chosen} onClick={() => run(hit)} onMouseMove={() => setAt(i)}>
            <hit.icon size={20} aria-hidden="true" />{hit.label}
          </li>
        ))}
      </ul>
      {hits.length === 0 && <p role="status" className="staff-find__none">Nothing matches “{text}”.</p>}
    </dialog>
  );
}
