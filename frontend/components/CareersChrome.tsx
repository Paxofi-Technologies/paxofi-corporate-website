import Link from "next/link";
import { ArtDefs } from "@/components/Art";
import Logo from "@/components/Logo";
import { FooterCity } from "@/components/SiteFooter";
import { HeaderBar } from "@/components/SiteHeader";
import { RECRUITMENT_EMAIL } from "@/lib/careers";
import { pageCopy } from "@/lib/page-copy-server";
import { siteUrl } from "@/lib/site";

/** Header and footer of careers.paxofi.com (D-018, D-037), linking back to the corporate website. */
export default async function CareersChrome({ children }: { children: React.ReactNode }) {
  const corporate = siteUrl();
  const site = await pageCopy("site");
  return (
    <div className="site">
      <a className="skip-link" href="#main">Skip to content</a>
      <ArtDefs />
      <HeaderBar
        badge="Careers"
        navLabel="Careers"
        menu={[
          { href: "/#process", label: "How we hire" },
          { href: "/#faq", label: "FAQ" },
          { href: "/verify", label: "Check a certificate" },
          { href: corporate, label: "paxofi.com" },
        ]}
        button={{ href: "/#roles", label: "Open roles" }}
      />
      {children}
      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <Logo tone="dark" />
            <p>The Paxofi Innovation Fellowship: remote, mentored and built on real projects. Join as a Fellow, Intern or Volunteer.</p>
            <p className="brand-descriptor">People | Products | Possibilities</p>
          </div>
          <nav aria-label="Footer">
            <h2 className="footer-heading">Join us</h2>
            <ul>
              <li><Link href="/#roles">Open roles</Link></li>
              <li><Link href="/#process">How we hire</Link></li>
              <li><Link href="/#faq">FAQ</Link></li>
            </ul>
          </nav>
          <div>
            <h2 className="footer-heading">For applicants</h2>
            <ul>
              <li><Link href="/privacy">Applicant privacy notice</Link></li>
              <li><Link href="/verify">Check a certificate</Link></li>
              <li><a href={`mailto:${RECRUITMENT_EMAIL}`}>{RECRUITMENT_EMAIL}</a></li>
            </ul>
          </div>
          <div>
            <h2 className="footer-heading">Paxofi</h2>
            <ul>
              <li><a href={`${corporate}/about`} rel="noopener">About Paxofi</a></li>
              <li><a href={corporate} rel="noopener">paxofi.com</a></li>
            </ul>
          </div>
        </div>
        <FooterCity signoff={site.footer_signoff} />
      </footer>
    </div>
  );
}
