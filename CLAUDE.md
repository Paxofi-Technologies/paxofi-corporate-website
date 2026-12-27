# Paxofi corporate website

## Design: Paxofi's rules take priority

Design skills and plugins advise only. Where their advice differs from the following, follow Paxofi:

- **Decisions:** `docs/DECISIONS.md`. The current look is D-036 (paxofi.com), D-037 (careers.paxofi.com) and D-038 (staff area). Brand colours and typeface come from D-002; taglines and brand lines from D-034. Later decisions replace earlier ones.
- **Styles:** use the tokens in `frontend/app/globals.css`, with `site.css` for the public sites and `admin/admin.css` for the staff area. Do not introduce another palette or typeface. Inter is self-hosted; never load fonts from a third party.
- **Colour contrast:** Sky Blue, Teal and Purple are only for icons, gradients and text on Navy (D-002).
- **Icons and pictures:** `lucide-react` icons and the SVG art in `frontend/lib/art.ts`; no stock pictures (D-036).
- **Content-Security-Policy** (`frontend/lib/csp.ts`): no style attributes, and no inline scripts without the nonce. Do not loosen it to follow a skill's example.
- **Wording:** keep the site's existing capitalisation and "and". Ignore skill rules asking for Title Case or "&". Most wording is edited by staff under Content → Page text.
- **Dependencies:** do not add a package only because a skill's example uses it (SWR, better-all, lru-cache, nuqs, virtua).
- **Motion:** honour `prefers-reduced-motion`, and never hide content while waiting for a script (D-036).
