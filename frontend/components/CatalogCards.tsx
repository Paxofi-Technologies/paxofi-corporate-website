import { createElement } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Banknote,
  Briefcase,
  Cloud,
  CodeXml,
  Cog,
  Database,
  Factory,
  FileDown,
  Globe,
  GraduationCap,
  HandHeart,
  HeartPulse,
  Landmark,
  Layers,
  Lightbulb,
  Lock,
  Megaphone,
  Network,
  Rocket,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sprout,
  Store,
  Truck,
  Workflow,
} from "lucide-react";
import { Art } from "@/components/Art";
import type { ArtName } from "@/lib/art";
import { PRODUCT_STATUSES, describeDownload, type CatalogItem, type ProductStatus } from "@/lib/catalog";

const ICONS: Record<string, LucideIcon> = {
  "shield-check": ShieldCheck,
  cog: Cog,
  code: CodeXml,
  network: Network,
  rocket: Rocket,
  workflow: Workflow,
  cloud: Cloud,
  megaphone: Megaphone,
  layers: Layers,
  globe: Globe,
  lightbulb: Lightbulb,
  briefcase: Briefcase,
  smartphone: Smartphone,
  database: Database,
  lock: Lock,
  banknote: Banknote,
  "graduation-cap": GraduationCap,
  "heart-pulse": HeartPulse,
  "shopping-cart": ShoppingCart,
  truck: Truck,
  landmark: Landmark,
  sprout: Sprout,
  factory: Factory,
  "hand-heart": HandHeart,
  store: Store,
};

/** Product maturity label (SRS 14.7, D-022), e.g. "In development". Text, not colour alone, carries the meaning. */
export function StatusPill({ status }: { status: ProductStatus | null | undefined }) {
  if (!status) return null;
  return (
    <span className="product-status" data-status={status}>
      <span className="visually-hidden">Status: </span>
      {PRODUCT_STATUSES[status]}
    </span>
  );
}

/** Draws one of the staff-selectable icons (unknown keys fall back to Layers). */
export function CatalogIcon({ name, size }: { name: string; size: number }) {
  return createElement(ICONS[name] ?? Layers, { size, strokeWidth: 1.75 });
}

/**
 * The item's picture (D-012). A plain img: the file comes from the API host,
 * already resized and stripped of metadata on upload, so Next's image
 * optimiser is not needed; width/height reserve the space while it loads.
 */
function CardImage({ item }: { item: CatalogItem }) {
  if (!item.image) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="card-image"
      src={item.image.src}
      alt={item.image.alt}
      width={item.image.width}
      height={item.image.height}
      loading="lazy"
      decoding="async"
    />
  );
}

/** Download link for the item's document, with its format and size for screen readers too. */
function CardDownload({ item }: { item: CatalogItem }) {
  if (!item.document) return null;
  return (
    <a className="card-download" href={item.document.href} download>
      <FileDown size={18} strokeWidth={1.75} aria-hidden="true" />
      <span>
        {item.document.title}{" "}
        <span className="card-download__meta">({describeDownload(item.document.format, item.document.sizeBytes)})</span>
      </span>
    </a>
  );
}

/** Products with their own illustration; any other shows its picture or its icon. */
const PRODUCT_ART: Record<string, ArtName> = { "paxofi-pay": "pay", paxoficloud: "cloud", "paxofi-core-framework": "core" };

function ProductPicture({ item }: { item: CatalogItem }) {
  if (item.image) return <CardImage item={item} />;
  const art = PRODUCT_ART[item.slug];
  if (art) return <Art name={art} />;
  return (
    <span className="product-picture-icon" aria-hidden="true">
      <CatalogIcon name={item.icon} size={140} />
    </span>
  );
}

/** Product card as on the home page and /products (also used for the staff-area preview). */
export function ProductCard({
  item,
  anchor = true,
  headingLevel = 2,
  children,
}: {
  item: CatalogItem;
  /** Gives the card its #slug address; once per page. */
  anchor?: boolean;
  headingLevel?: 2 | 3;
  children?: React.ReactNode;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article id={anchor ? item.slug : undefined} className="product-card">
      <div className="product-text">
        {(item.label || item.status) && (
          <span className="product-meta">
            {item.label && <span className="product-label">{item.label}</span>}
            <StatusPill status={item.status} />
          </span>
        )}
        <Heading>{item.name}</Heading>
        <p>{item.summary}</p>
        {item.points.length > 0 && (
          <ul className="check-list">
            {item.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        )}
        <CardDownload item={item} />
        {children}
      </div>
      <div className="product-picture">
        <ProductPicture item={item} />
      </div>
    </article>
  );
}

/** Service card as on /services (also used for the staff-area preview). */
export function ServiceCard({ item, anchor = false }: { item: CatalogItem; anchor?: boolean }) {
  return (
    <article id={anchor ? item.slug : undefined} className="icon-card">
      <CardImage item={item} />
      <span className="icon-badge icon-badge--blue" aria-hidden="true">
        <CatalogIcon name={item.icon} size={24} />
      </span>
      <h3>{item.name}</h3>
      <p>{item.summary}</p>
      <CardDownload item={item} />
    </article>
  );
}

/** Industry card as on /industries: links to the industry's own page (D-022). */
export function IndustryCard({ item, preview = false }: { item: CatalogItem; preview?: boolean }) {
  const title = preview ? item.name : <Link href={`/industries/${item.slug}`} className="card-link">{item.name}</Link>;
  return (
    <article className="icon-card industry-card">
      <CardImage item={item} />
      <span className="icon-badge icon-badge--blue" aria-hidden="true">
        <CatalogIcon name={item.icon} size={24} />
      </span>
      <h3>{title}</h3>
      <p>{item.summary}</p>
      {!preview && (
        <span className="industry-card__more" aria-hidden="true">
          Explore <ArrowRight size={16} strokeWidth={2} />
        </span>
      )}
    </article>
  );
}
