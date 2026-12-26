"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { initials } from "@/lib/staff-overview";

/** A panel that slides over the page from the right (D-038). Escape, the button or the dimmed page close it. */
export default function Drawer({ title, about, name, onClose, children }: { title: string; about?: React.ReactNode; /** Whose initials to show. */ name?: string; onClose: () => void; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="drawer"
      aria-labelledby="drawer-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="drawer__body">
        <div className="drawer__head">
          {name && <Face name={name} />}
          <div>
            <h2 id="drawer-title">{title}</h2>
            {about && <p>{about}</p>}
          </div>
          <button type="button" className="staff-icon" aria-label="Close" onClick={onClose}><X size={22} aria-hidden="true" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Initials on one of four soft colours, always the same one for the same name. */
export function Face({ name }: { name: string }) {
  const tone = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4;
  return <span className={`staff-face staff-face--${tone}`} aria-hidden="true">{initials(name)}</span>;
}
