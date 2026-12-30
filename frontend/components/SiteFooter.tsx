import Link from "next/link";
import Logo from "@/components/Logo";
import { type PageCopy, type SiteLink, defaultCopy, siteLinks } from "@/lib/page-copy";
import { SITE } from "@/lib/site";

/** The footer; its wording and links come from the staff area (Menu and footer, D-015). Resources, Privacy and Terms stay fixed. */
export default function SiteFooter({ copy = defaultCopy("site") }: { copy?: PageCopy }) {
  const { menu, contact } = siteLinks(copy);
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo tone="dark" />
          <p>{copy.footer_text}</p>
          <p className="brand-descriptor">People | Products | Possibilities</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="footer-heading">{copy.footer_explore_heading}</h2>
          <ul>
            {menu.map((link) => (
              <li key={`${link.href}|${link.label}`}>
                <FooterLink {...link} />
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="footer-heading">{copy.footer_contact_heading}</h2>
          <ul>
            <li>
              <a href={`mailto:${copy.footer_email}`}>{copy.footer_email}</a>
            </li>
            {contact.map((link) => (
              <li key={`${link.href}|${link.label}`}>
                <FooterLink {...link} />
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="footer-heading">{copy.footer_company_heading}</h2>
          <ul>
            <li>
              <Link href="/resources">Resources</Link>
            </li>
            <li>
              <Link href="/privacy">Privacy</Link>
            </li>
            <li>
              <Link href="/terms">Terms</Link>
            </li>
          </ul>
        </div>
      </div>
      <FooterCity signoff={copy.footer_signoff} />
    </footer>
  );
}

/** The sign-off, the city at night and the copyright line; both public sites end with it. */
export function FooterCity({ signoff }: { signoff: string }) {
  return (
    <>
      <p className="footer-signoff">{signoff}</p>
      {/* Drawn by scripts/city-night.mjs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="footer-city" src="/art/city-night.svg" alt="" width={1600} height={600} loading="lazy" decoding="async" />
      <div className="footer-bottom">
        <div className="container">© {new Date().getFullYear()} {SITE.legalName}. All rights reserved.</div>
      </div>
    </>
  );
}

function FooterLink({ href, label }: SiteLink) {
  return href.startsWith("/") ? <Link href={href}>{label}</Link> : <a href={href} rel="noopener">{label}</a>;
}
