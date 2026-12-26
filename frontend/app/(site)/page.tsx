import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Art } from "@/components/Art";
import { CatalogIcon, ProductCard } from "@/components/CatalogCards";
import HomeHero from "@/components/HomeHero";
import { CtaBand, SectionHead } from "@/components/Sections";
import ServiceSwitch from "@/components/ServiceSwitch";
import ValuePanels from "@/components/ValuePanels";
import { loadCatalog } from "@/lib/catalog";
import { resolveApiBase } from "@/lib/contact";
import { pageCopy } from "@/lib/page-copy-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await pageCopy("home");
  return { alternates: { canonical: "/" }, description: t.meta_description };
}

// Pictures and colours stay fixed; their words are edited in the staff area (D-015).
const values = [
  { art: "people", tone: "blue" },
  { art: "idea", tone: "sky" },
  { art: "solve", tone: "teal" },
  { art: "globe", tone: "purple" },
] as const;
const services = [
  { art: "software", tone: "blue" },
  { art: "product", tone: "lilac" },
  { art: "infra", tone: "sky" },
  { art: "growth", tone: "teal" },
  { art: "mobile", tone: "deep" },
  { art: "consult", tone: "purple" },
] as const;
const phases = ["build", "operate", "scale"] as const;

export default async function Home() {
  // Products and industries are edited in the staff area (D-011, D-022); every other word on the page too (D-015).
  // The industries and fellowship sections reuse the wording of their own pages, so it is edited once.
  const api = resolveApiBase(process.env);
  const [products, industries, t, onProducts, onIndustries, onCareers] = await Promise.all([
    loadCatalog("products", api), loadCatalog("industries", api), pageCopy("home"), pageCopy("products"), pageCopy("industries"), pageCopy("careers"),
  ]);
  return (
    <>
      <HomeHero scene={<Art name="city" />}>
        <span className="eyebrow">{t.hero_eyebrow}</span>
        <h1>
          <span>{t.hero_title_start} {t.hero_title_highlight}</span> <span>{t.hero_title_end}</span>
        </h1>
        <p className="hero-lead">{t.hero_lead}</p>
        <div className="actions">
          <Link className="button button--light" href="/contact">
            {t.hero_primary_button} <ArrowRight size={20} aria-hidden="true" />
          </Link>
          <Link className="button button--ghost" href="/services">{t.hero_secondary_button}</Link>
        </div>
      </HomeHero>

      <section className="section">
        <div className="container">
          <SectionHead eyebrow={t.values_eyebrow} title={t.values_title} intro={t.values_intro} />
          <ValuePanels
            panels={values.map(({ art, tone }, i) => ({ title: t[`value_${i + 1}_title`], text: t[`value_${i + 1}_text`], tone, art: <Art name={art} /> }))}
          />
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <SectionHead eyebrow={t.services_eyebrow} title={t.services_title} intro={t.services_intro} />
          <ServiceSwitch
            services={services.map(({ art, tone }, i) => ({ title: t[`service_${i + 1}_title`], text: t[`service_${i + 1}_text`], tone, art: <Art name={art} /> }))}
          />
          <Link className="text-link section-link" href="/services">
            {t.services_link} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead eyebrow={t.products_eyebrow} title={t.products_title} intro={onProducts.hero_intro} />
          <div className="product-stack">
            {products.map((item) => (
              <ProductCard key={item.slug} item={item} anchor={false} headingLevel={3}>
                <Link className="text-link" href={`/products#${item.slug}`}>
                  More about {item.name} <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </ProductCard>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <SectionHead eyebrow={t.approach_eyebrow} title={t.approach_title} />
          <ol className="phases">
            {phases.map((art, i) => (
              <li className="phase" key={art}>
                <Art name={art} />
                <h3>{t[`step_${i + 1}_title`]}</h3>
                <p>{t[`step_${i + 1}_text`]}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {industries.length > 0 && (
        <section className="section">
          <div className="container">
            <SectionHead eyebrow={onIndustries.hero_eyebrow} title={onIndustries.hero_title} intro={onIndustries.hero_intro} />
            <ul className="sectors">
              {industries.map((item) => (
                <li key={item.slug}>
                  <Link className="sector" href={`/industries/${item.slug}`}>
                    <CatalogIcon name={item.icon} size={36} />
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="fellowship">
        <div className="container fellowship__inner">
          <div className="fellowship__text">
            <span className="eyebrow">{onCareers.pif_eyebrow}</span>
            <h2>{onCareers.pif_title}</h2>
            <p>{onCareers.pif_text}</p>
            <p className="fellowship__note">{onCareers.pif_point_5}</p>
            <Link className="button button--light" href="/careers">
              {onCareers.cta_button} <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </div>
          <Art name="team" />
        </div>
      </section>

      <CtaBand title={t.cta_title} text={t.cta_text} label={t.cta_button} />
    </>
  );
}
