import Image from "next/image";
import { content, splitEvents, todayLA } from "@/lib/content-adapter";
import { site } from "@/content/site";
import { faqCategories } from "@/content/faqs";
import { heroPhoto } from "@/content/images";
import { primaryNav } from "@/content/navigation";
import { SiteSearch } from "@/components/SiteSearch";
import { ButtonLink, SmartLink } from "@/components/SmartLink";
import { AddressCheck } from "@/components/AddressCheck";
import { HeroParallax } from "@/components/HeroParallax";
import { Icon } from "@/components/Icon";
import { TopicPills } from "@/components/TopicPills";
import { NeighborhoodCard, LatestList, QuickService, SectionHead } from "@/components/Cards";
import { EventList } from "@/components/Events";
import { FaqList } from "@/components/Faq";
import { EmptyState, RepresentationNotice } from "@/components/Layout";

export const revalidate = 3600; // re-evaluate "upcoming" hourly

export default function HomePage() {
  const order = primaryNav.find((s) => s.id === "topics")!.groups.flatMap((g) => g.links.map((l) => l.href.split("/")[2]));
  const topics = order.map((slug) => content.topic(slug)!).filter(Boolean);
  const { upcoming } = splitEvents(content.events(), todayLA());
  const updates = [...content.hotTopics()].sort((a, b) => b.sourceUpdated.localeCompare(a.sourceUpdated));

  return (
    <>
      <section className="hero hero--photo on-dark" aria-labelledby="hero-title">
        <HeroParallax src={heroPhoto.src} />
        <div className="container hero__inner">
          <div className="hero__content">
            <h1 id="hero-title">
              <span className="hero__pre">Welcome to the </span>
              <span className="hero__name">Council District 4 </span>
              <span className="hero__post">Information Hub</span>
            </h1>
            <p className="lede">Find City services, neighborhood information, and resources for your community.</p>
            <SiteSearch id="hero-search" variant="hero" />
            <div className="btn-row">
              <ButtonLink href="/need-help/">Get in Touch With Us</ButtonLink>
              <SmartLink href={site.myla311.web} className="btn btn--secondary btn--311">
                <Image src="/brand/myla311-logo.png" alt="" width={26} height={24} />
                Report a City Issue
              </SmartLink>
            </div>
          </div>
        </div>
      </section>

      <RepresentationNotice />

      <section className="section section--tight" aria-labelledby="quick-title">
        <div className="container">
          <h2 id="quick-title" className="section-label">Quick Resource Links</h2>
          <ul className="quick" role="list">
            <QuickService href="/need-help/" label="Request assistance" hint="Ask the district office for help" color="city" icon="mail" />
            <QuickService href={site.myla311.web} label="MyLA311" hint="Report an issue or request a service" color="teal" icon="phone" />
            <QuickService href="/city-service/emergency-services/" label="Emergency information" hint="Alerts, preparedness, recovery" color="red" icon="alert" />
            <QuickService href="/initiative/renters-rights/" label="Housing & renter help" hint="Tenant protections and legal help" color="terracotta" icon="key" />
            <QuickService href="/transit-traffic-safety-requests/" label="Street & traffic requests" hint="Signs, signals, parking, repairs" color="teal" icon="bus" />
            <QuickService href="/city-service/for-businesses/" label="Business resources" hint="Permits, taxes, free advising" color="ochre" icon="store" />
          </ul>
        </div>
      </section>

      {/* Caretaker's welcome letter (client copy, Dec 31, 2026). Staging first. */}
      {site.caretakerLetterEnabled && <section className="section caretaker" aria-labelledby="caretaker-title">
        <div className="container caretaker__grid">
          <div className="caretaker__photo">
            <Image src="/images/caretaker-traci-park-v2.webp" alt="Councilwoman Traci Park standing on a city street" width={640} height={800} sizes="(min-width: 48rem) 24rem, 100vw" />
          </div>
          <div className="caretaker__letter">
            <h2 id="caretaker-title">Meet Your CD4 Caretaker</h2>
            <p>Hi, Council District 4. I’m Traci Park. The Council President has asked me to serve as the caretaker for CD4.</p>
            <p>My role is to help oversee the work in your district, from filling potholes and addressing homeless encampments to getting trees trimmed and keeping your neighborhood safe.</p>
            <p>My goal is straightforward. I want to keep services moving, address problems as they arise in your neighborhoods, and make sure CD4 residents have someone at City Hall they can turn to during this transition.</p>
            <p>I look forward to meeting you, listening to your concerns, and getting to work.</p>
            <p className="caretaker__close">Sincerely,</p>
            {/* The signature is decorative: her name follows as text. */}
            <Image className="caretaker__signature" src="/brand/traci-park-signature.svg" alt="" width={216} height={72} unoptimized />
            <p className="caretaker__name"><strong>Traci Park</strong><br />Your Council Caretaker</p>
          </div>
        </div>
      </section>}

      <section className="section section--cream" aria-labelledby="checker-title">
        <div className="container checker">
          <div>
            <p className="eyebrow" style={{ color: "var(--muted)" }}>District Checker</p>
            <h2 id="checker-title">Am I in District 4?</h2>
            <p className="lede" style={{ marginTop: "var(--s3)" }}>The district spans the San Fernando Valley, the Hollywood Hills, and central Los Angeles. Some neighborhoods are split between Council districts, so check your address to be sure.</p>
            <AddressCheck />
          </div>
          <Image src="/brand/cd4-map.svg" alt="Outline map of Council District 4, which runs from Reseda and Encino in the San Fernando Valley east to Los Feliz and Silver Lake." width={560} height={300} unoptimized />
        </div>
      </section>

      <section className="section section--centered" aria-labelledby="topics-title">
        <div className="container">
          <h2 id="topics-title" className="section-title">Topics & Resources</h2>
          <p className="section-intro">Plain-language guides to City programs, with links to the agencies that run them.</p>
          <TopicPills topics={topics} collapseAfter={5} />
          <p style={{ marginTop: "var(--s5)" }}><SmartLink className="arrow-link" href="/topics-resources/">All topics <Icon name="arrow" size={16} /></SmartLink></p>
        </div>
      </section>

      <section className="section section--wash" aria-labelledby="hoods-title">
        <div className="container">
          <SectionHead home id="hoods-title" title="Explore Your Neighborhood"
            action={<SmartLink className="arrow-link" href="/neighborhoods/">All neighborhoods <Icon name="arrow" size={16} /></SmartLink>} />
          <div className="grid grid--3">
            {content.neighborhoods().map((n) => <NeighborhoodCard key={n.slug} n={n} />)}
          </div>
        </div>
      </section>

      <section className="section section--cream" aria-labelledby="updates-title">
        <div className="container">
          <div className="latest-head">
            <h2 id="updates-title" className="section-title">Community Updates</h2>
            {site.newsEventsEnabled && <SmartLink className="arrow-link" href="/news/">See all <Icon name="arrow" size={16} /></SmartLink>}
          </div>
          <LatestList items={updates.slice(0, 4)} />
        </div>
      </section>

      {site.newsEventsEnabled && <section className="section" aria-labelledby="events-title">
        <div className="container">
          <SectionHead home id="events-title" title="Events"
            action={<SmartLink className="arrow-link" href="/events/">Events calendar and past events <Icon name="arrow" size={16} /></SmartLink>} />
          {upcoming.length ? <EventList events={upcoming.slice(0, 4)} /> : (
            <EmptyState title="No upcoming events are listed"
              actions={<><ButtonLink href="/events/" variant="secondary">View past events</ButtonLink><ButtonLink href="/sign-up/" variant="quiet">Sign up for updates</ButtonLink></>}>
              <p>The district has not published any future events. New events appear here when they are announced.</p>
            </EmptyState>
          )}
        </div>
      </section>}

      <section className="section section--tight" aria-labelledby="clerk-title">
        <div className="container">
          <div className="clerk on-dark">
            <a className="clerk__logo" href="https://clerk.lacity.gov/"><Image src="/brand/city-clerk-logo.svg" alt="Office of the City Clerk" width={200} height={86} unoptimized loading="eager" /></a>
            <div>
              <h2 id="clerk-title">{site.cityClerk.heading}</h2>
              <p style={{ marginTop: "0.5rem", maxWidth: "62ch" }}>{site.cityClerk.body}</p>
              <ul role="list">
                {site.cityClerk.links.map((l) => <li key={l.href}><SmartLink href={l.href}>{l.label}</SmartLink></li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section contact-band on-dark" aria-labelledby="contact-title">
        <div className="container">
          <div className="contact-row">
            <div>
              <h2 id="contact-title" className="section-title">Contact & Stay Connected</h2>
              <p className="muted" style={{ marginTop: "0.75rem", maxWidth: "40ch" }}>Reach the district office, or subscribe to email updates about services, events, and your neighborhood.</p>
            </div>
            <div className="btn-row">
              <ButtonLink href="/need-help/">Contact the office</ButtonLink>
              <ButtonLink href="/sign-up/" variant="secondary">Sign up for updates</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="faq-title">
        <div className="container faq-wrap">
          <h2 id="faq-title" className="section-title">Frequently Asked Questions</h2>
          {faqCategories.map((cat) => (
            <section key={cat.id} className="faq-cat" aria-labelledby={`faq-${cat.id}`}>
              <h3 id={`faq-${cat.id}`} className="section-label">{cat.title}</h3>
              <FaqList items={cat.items.filter((f) => f.featured)} />
            </section>
          ))}
          <div className="btn-row" style={{ marginTop: "var(--s6)" }}>
            <ButtonLink href="/faq/" variant="secondary">Read more FAQs</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
