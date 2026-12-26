import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, ClipboardCheck, Clock, Globe, GraduationCap, HandHeart, Mail, PenTool, Rocket, Search, Sparkles, UserCog, Users } from "lucide-react";
import { Art } from "@/components/Art";
import HomeHero from "@/components/HomeHero";
import { SectionHead } from "@/components/Sections";
import { RECRUITMENT_EMAIL, groupRoles, loadRoles, loadStatus, roleLook } from "@/lib/careers";
import { resolveApiBase } from "@/lib/contact";
import { pageCopy } from "@/lib/page-copy-server";

// Open roles come from the API on each request (edited in the staff area, D-018);
// the rest of the wording is the Careers page text (Content → Page text → Careers).
export const dynamic = "force-dynamic";

const glanceIcons = [Globe, Clock, CalendarDays, GraduationCap, HandHeart];
const processIcons = [Search, PenTool, ClipboardCheck, Users, CheckCircle2, UserCog, Rocket];

export default async function CareersHome() {
  const apiBase = resolveApiBase(process.env);
  const [t, roles, status] = await Promise.all([pageCopy("careers"), loadRoles(apiBase), loadStatus(apiBase)]);
  const groups = roles === null ? [] : groupRoles(roles);
  // The short opening sentences stand over the city; the longer last one explains the programme below it.
  const sentences = t.pif_text.split(/(?<=\.)\s+/);
  const about = sentences.length > 1 ? sentences.pop() : null;
  return (
    <>
      <HomeHero scene={<Art name="city" />}>
        <span className="eyebrow">{t.pif_eyebrow}</span>
        {/* One sentence a line: "Build. / Learn. / Contribute." */}
        <h1>{t.pif_title.split(/(?<=\.)\s+/).map((line, i) => <span key={i}>{line} </span>)}</h1>
        <p className="hero-lead">{sentences.join(" ")}</p>
        <div className="actions">
          <Link className="button button--light" href="/#roles">See open roles <ArrowRight size={20} aria-hidden="true" /></Link>
          <Link className="button button--ghost" href="/#process">How we hire</Link>
        </div>
      </HomeHero>

      <section className="fellowship">
        <div className="container fellowship__inner">
          <div className="fellowship__text">
            <h2>The fellowship at a glance</h2>
            {about && <p>{about}</p>}
            <ul className="glance">
              {glanceIcons.map((Icon, i) => <li key={i}><Icon aria-hidden="true" /> {t[`pif_point_${i + 1}`]}</li>)}
            </ul>
          </div>
          <Art name="team" />
        </div>
      </section>

      <section className="section" id="roles" tabIndex={-1}>
        <div className="container">
          <SectionHead eyebrow={t.roles_eyebrow} title="Open roles" intro="Every position is remote and part of an unpaid learning programme. Fellows and Interns commit at least 15 hours a week, Volunteers at least 10. Choose how you want to join, then the role that matches your strongest skills." />
          {status !== null && status.closed && (
            <p className="notice" role="status">
              <strong>Applications are closed{status.closesOn ? ` (the last day was ${status.closesOn})` : ""}.</strong> You can still read about every role. New intakes are announced here.
            </p>
          )}
          {status !== null && !status.open && !status.closed && (
            <p className="notice" role="status">
              <strong>Applications open{status.opensOn ? ` on ${status.opensOn}` : " soon"}.</strong> You can read about every role now and apply from that day.
            </p>
          )}
          {status !== null && status.open && status.closesOn && (
            <p className="notice" role="status"><strong>The last day to apply is {status.closesOn}.</strong></p>
          )}
          {status !== null && status.open && status.cohort === "Cohort 1" && status.cohort1ClosesOn && (
            <p className="notice" role="status"><strong>Cohort 1 applications close on {status.cohort1ClosesOn}.</strong> Applications stay open afterwards for our talent pool and the next cohort.</p>
          )}
          {status !== null && status.open && status.cohort === "Cohort 2" && (
            <p className="notice" role="status"><strong>Cohort 1 applications have closed.</strong> You can still apply: we consider later applications for our talent pool and the next cohort.</p>
          )}
          {roles === null ? (
            <p className="form-status" data-state="error" role="alert">
              We could not load the open roles just now. Please refresh in a minute, or email <a href={`mailto:${RECRUITMENT_EMAIL}`}>{RECRUITMENT_EMAIL}</a>.
            </p>
          ) : groups.length === 0 ? (
            <p>There are no open roles right now. New intakes are announced here and on LinkedIn; you are welcome to email <a href={`mailto:${RECRUITMENT_EMAIL}`}>{RECRUITMENT_EMAIL}</a>.</p>
          ) : (
            <ul className="role-cards">
              {groups.map((group) => (
                <li key={group.code || group.name} className="role-card role-card--group">
                  <RolePicture slug={group.roles[0].slug} />
                  <div className="role-card__text">
                    <h3>{group.name}</h3>
                    <p className="role-meta">{group.family} · Remote</p>
                    <p>{group.summary}</p>
                    <ul className="role-offers" aria-label={`${group.name}: ways to join`}>
                      {group.roles.map((role) => (
                        <li key={role.slug}>
                          <Link href={`/roles/${role.slug}`} aria-label={`${role.title}: view role and apply`}>
                            {role.engagement.label} <ArrowRight size={14} aria-hidden="true" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead eyebrow={t.pif_eyebrow} title={t.journey_title} intro={t.journey_intro} />
          <ol className="journey">
            {[1, 2, 3, 4, 5].map((i) => (
              <li key={i}>
                <span className="journey-number" aria-hidden="true">{String(i).padStart(2, "0")}</span>
                <h3>{t[`journey_${i}_title`]}</h3>
                <p>{t[`journey_${i}_text`]}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--tint" id="process" tabIndex={-1}>
        <div className="container">
          <SectionHead eyebrow={t.roles_eyebrow} title={t.process_title} intro={t.process_intro} />
          <ol className="process">
            {processIcons.map((Icon, i) => (
              <li key={i}>
                <span className="process-icon" aria-hidden="true"><Icon size={22} strokeWidth={1.75} /></span>
                <span className="process-number" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <span className="process-label">{t[`process_${i + 1}`]}</span>
              </li>
            ))}
          </ol>
          <div className="experience-panel">
            <h3>{t.experience_title}</h3>
            <ul className="check-list check-list--light check-list--columns">
              {[1, 2, 3, 4, 5].map((i) => <li key={i}>{t[`experience_${i}`]}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="section" id="faq" tabIndex={-1}>
        <div className="container grid faq-grid">
          <div className="faq-panel">
            <h2>{t.faq_title}</h2>
            <div className="faq-list">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                <details key={i}>
                  <summary>{t[`faq_${i}_q`]}</summary>
                  <p>{t[`faq_${i}_a`]}</p>
                </details>
              ))}
            </div>
          </div>
          <aside className="feature-panel" aria-labelledby="equal-heading">
            <span className="icon-badge icon-badge--blue" aria-hidden="true">
              <Sparkles size={24} strokeWidth={1.75} />
            </span>
            <h2 id="equal-heading">{t.equal_title}</h2>
            <p>{t.equal_text}</p>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="spotlight">
            <div>
              <h2>{t.cta_title}</h2>
              <p>{t.cta_text}</p>
              <p className="spotlight-contact">
                <Mail size={16} aria-hidden="true" /> {t.cta_contact} <a href={`mailto:${RECRUITMENT_EMAIL}`}>{RECRUITMENT_EMAIL}</a>
              </p>
            </div>
            <Link className="button button--light" href="/#roles">See open roles <ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}

function RolePicture({ slug }: { slug: string }) {
  const { art, tone } = roleLook(slug);
  return <div className={`role-card__picture tone-${tone}`}><Art name={art} /></div>;
}
