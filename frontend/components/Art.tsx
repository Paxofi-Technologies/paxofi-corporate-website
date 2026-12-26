import { ART_DEFS, type ArtName, drawing } from "@/lib/art";

/** One illustration (D-036). Always decorative: the words beside it carry the meaning. */
export function Art({ name, className }: { name: ArtName; className?: string }) {
  const { viewBox, body } = drawing(name);
  return (
    <svg
      className={`art art--${name}${className ? ` ${className}` : ""}`}
      viewBox={viewBox}
      preserveAspectRatio={name === "city" ? "xMidYMax slice" : undefined}
      aria-hidden="true"
      focusable="false"
      // Static drawings from lib/art.ts; never contains user input.
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}

/** Gradients the illustrations share; once per page, before the first picture. */
export function ArtDefs() {
  return (
    <svg className="art-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs dangerouslySetInnerHTML={{ __html: ART_DEFS }} />
    </svg>
  );
}
