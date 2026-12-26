"use client";

import { useState } from "react";

export type ValuePanel = { title: string; text: string; tone: "blue" | "sky" | "teal" | "purple"; art: React.ReactNode };

/** The four values as illustrated panels; the one under the pointer opens wider. */
export default function ValuePanels({ panels }: { panels: ValuePanel[] }) {
  const [wide, setWide] = useState(0);
  return (
    <div className="value-panels">
      {panels.map(({ title, text, tone, art }, i) => (
        <article key={i} className={`value-panel tone-${tone}`} data-wide={i === wide} onPointerEnter={() => setWide(i)}>
          <h3>{title}</h3>
          <p>{text}</p>
          {art}
        </article>
      ))}
    </div>
  );
}
