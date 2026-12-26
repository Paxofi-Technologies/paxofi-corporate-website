import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArtDefs } from "@/components/Art";
import CareersChrome from "@/components/CareersChrome";
import { PageHero } from "@/components/Sections";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { isCareersSite } from "@/lib/careers";
import { pageCopy } from "@/lib/page-copy-server";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: true } };

// Rendered by the root layout for any unknown address, so it brings the public chrome itself.
export default async function NotFound() {
  if (isCareersSite()) return <CareersChrome>{page("See open roles", "/#roles")}</CareersChrome>;
  const site = await pageCopy("site");
  return (
    <div className="site">
      <a className="skip-link" href="#main">Skip to content</a>
      <ArtDefs />
      <SiteHeader copy={site} />
      {page("Contact us", "/contact")}
      <SiteFooter copy={site} />
    </div>
  );
}

function page(label: string, href: string) {
  return (
    <main id="main" tabIndex={-1}>
      <PageHero tone="blue" art="idea" eyebrow="404" title="Page not found." intro="The page you requested does not exist or has moved.">
        <div className="actions">
          <Link className="button button--primary" href="/">
            <ArrowLeft size={18} aria-hidden="true" /> Return home
          </Link>
          <Link className="button button--outline" href={href}>{label}</Link>
        </div>
      </PageHero>
    </main>
  );
}
