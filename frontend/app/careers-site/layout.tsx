import type { Metadata } from "next";
import { headers } from "next/headers";
import CareersChrome from "@/components/CareersChrome";
import SiteMotion from "@/components/SiteMotion";
import CampaignCapture from "./CampaignCapture";
import { RECRUITMENT_EMAIL, careersSiteUrl } from "@/lib/careers";
import { CAREERS_SHARE_IMAGE, SITE, siteUrl } from "@/lib/site";
import { isStaging } from "@/lib/staging";

const DESCRIPTION =
  "Build. Learn. Contribute. Join the Paxofi Innovation Fellowship (PIF 2026) as a Fellow, Intern or Volunteer: remote, mentored, with real projects. An unpaid learning programme.";

/** careers.paxofi.com (D-018): its own address, title and search settings, read at run time. */
export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(careersSiteUrl()),
    title: { default: "Careers at Paxofi — Paxofi Innovation Fellowship", template: "%s | Paxofi Careers" },
    description: DESCRIPTION,
    alternates: { canonical: "/" },
    openGraph: { siteName: "Paxofi Careers", type: "website", url: "/", title: "Careers at Paxofi", description: DESCRIPTION, images: [CAREERS_SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title: "Careers at Paxofi", description: DESCRIPTION, images: [CAREERS_SHARE_IMAGE.url] },
    robots: isStaging() ? { index: false, follow: false } : { index: true, follow: true },
  };
}

/** The careers site: its own menu and footer in the look of the corporate website (D-037). */
export default async function CareersLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const corporate = siteUrl();
  return (
    <CareersChrome>
      <main id="main" tabIndex={-1}>{children}</main>
      <CampaignCapture />
      <SiteMotion />
      <script
        type="application/ld+json"
        nonce={nonce}
        // Static data only; never interpolate user input here.
        dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: SITE.legalName, url: corporate, email: RECRUITMENT_EMAIL }) }}
      />
    </CareersChrome>
  );
}
