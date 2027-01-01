import type { ContentMeta } from "./types";

const env = process.env.NEXT_PUBLIC_SITE_ENV ?? "staging";

/**
 * Admin-editable site configuration. Nothing here should be changed to assert a
 * fact (office details, representation status) that has not been verified
 * against the official source named beside it.
 */
export const site = {
  name: "Council District 4",
  owner: "City of Los Angeles",
  tagline: "A simpler way to connect with your city.",
  description:
    "Find City services, neighborhood information, and resources for your community in Los Angeles Council District 4.",
  env,
  isProduction: env === "production",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://cd4.lacity.gov",
  liveOrigin: "https://cd4.lacity.gov",
  lastContentReview: "2026-11-17",

  /**
   * Header and sign-up pop-up logo during the office transition (client requests, Dec 23 and 30, 2026): replaces the seal and
   * "Council District 4 / City of Los Angeles" wordmark. Set to null to bring the wordmark back.
   */
  headerLogo: {
    // Vector artwork supplied by the client (Dec 31, 2026), used unaltered.
    src: "/brand/cd4-caretaker-logo-horizontal.svg",
    /** White version, for the sign-up pop-up's dark photo background. */
    whiteSrc: "/brand/cd4-caretaker-logo-horizontal-white.svg",
    alt: "Los Angeles Councilwoman Traci Park, 4th District Caretaker",
    width: 964,
    height: 238,
    /** Stacked version, shown in the footer. */
    stacked: { src: "/brand/cd4-caretaker-logo-stacked.svg", width: 281, height: 333 },
    /** Stacked logo in white for the navy footer: the client's stacked artwork with the navy and teal fills set to white, the same recipe as their white horizontal version. */
    stackedWhiteSrc: "/brand/cd4-caretaker-logo-stacked-white.svg",
  } as { src: string; whiteSrc: string; alt: string; width: number; height: number; stacked: { src: string; width: number; height: number }; stackedWhiteSrc: string } | null,

  /** Staging notice bar at the top of non-production builds. Off at the owner's request (Dec 2026). */
  showStagingBanner: false,

  /**
   * News & Events section (news hub, events, event pages, press releases, newsletters).
   * Hidden at the owner's request (Dec 2026): the pages return "not found" and every link to them is removed.
   * The code and content stay; set to true to bring the section back.
   */
  newsEventsEnabled: false,

  /**
   * Home page "Meet Your CD4 Caretaker" letter. Held back from the live site at the client's request (Dec 31, 2026):
   * it shows on staging only. Set to true to publish it on cd4.lacity.gov.
   */
  caretakerLetterEnabled: env !== "production",

  /** "official" loads the City widget from navbar.lacity.org (default); "static" shows only the built-in copy of that bar. */
  cityNavbar: (process.env.NEXT_PUBLIC_CITY_NAVBAR === "static" ? "static" : "official") as "official" | "static",

  /** Languages offered in the header language menu (handed to Google Translate's page-translation service). */
  languages: [
    { code: "es", label: "Español" },
    { code: "hy", label: "Հայերեն" },
    { code: "ko", label: "한국어" },
    { code: "zh-CN", label: "中文（简体）" },
    { code: "zh-TW", label: "中文（繁體）" },
    { code: "tl", label: "Tagalog" },
    { code: "fa", label: "فارسی" },
    { code: "ru", label: "Русский" },
    { code: "ja", label: "日本語" },
    { code: "vi", label: "Tiếng Việt" },
    { code: "th", label: "ไทย" },
  ],

  /**
   * Sign-up prompt shown once, a few seconds into a visit. Set enabled to false to turn it off.
   * It frames the district's existing Indigov sign-up form (the same one as /sign-up/). The form's fields,
   * required marks, steps and button color are set in Indigov, not here: to show only name and email with a
   * yellow button, create or edit the form in Indigov and put its URL in formUrl.
   */
  signupPrompt: {
    enabled: true,
    delayMs: 6000,
    /** After it is closed, do not show it again for this many days. */
    quietDays: 30,
    heading: "Be the first to know",
    body: "Sign up for email updates on what’s happening in your neighborhood.",
    formUrl: "https://forms.indigov.com/customers/councilmember-nithyaraman/ea1b0b81-fd18-49ad-ac34-4eb39ae86388",
    /** Tall enough for the form's first step with all of its validation messages showing, so its button stays in view. */
    formHeight: 520,
    /** Page the prompt is never shown on. */
    href: "/sign-up/",
  },

  /**
   * Office contact details as published on cd4.lacity.gov on the verifiedAt date.
   */
  contact: {
    phone: "213-473-7004",
    phoneHref: "tel:+12134737004",
    email: "contactCD4@lacity.org",
    /** Caretaker office inbox, shown in the footer during the transition (client request, Dec 23, 2026). */
    caretakerEmail: "cd4caretaker@lacity.org",
    offices: [
      { name: "City Hall Office", lines: ["200 N Spring St., Suite 415", "Los Angeles, CA 90012"] },
    ],
    pressEmail: "cd4comms@lacity.org",
    social: [
      { label: "Instagram", href: "https://www.instagram.com/cd4losangeles/" },
      { label: "Facebook", href: "https://www.facebook.com/cd4losangeles/" },
      { label: "X", href: "https://twitter.com/cd4losangeles" },
      { label: "TikTok", href: "https://tiktok.com/@cd4losangeles" },
      { label: "Bluesky", href: "https://bsky.app/profile/cd4losangeles.bsky.social" },
    ],
    meta: {
      route: "/need-help/",
      sourceUrl: "https://cd4.lacity.gov/need-help/",
      verifiedAt: "2026-12-14",
      contentOwner: "Council District 4 office",
      status: "verified",
    } satisfies ContentMeta,
  },

  /**
   * Header weather and air-quality readout (served by /api/weather).
   * With ACCUWEATHER_API_KEY set, conditions come from AccuWeather's API for the location below and the
   * readout is credited "Powered by AccuWeather". Without a key it uses Open-Meteo's free, keyless API
   * (CC BY 4.0, non-commercial tier) and is credited to Open-Meteo instead. Air quality is Open-Meteo either way.
   */
  weather: {
    latitude: 34.159,
    longitude: -118.501,
    /** From accuweather.com/en/us/encino/91316/…/327083 */
    accuWeatherLocationKey: "327083",
    /** Credit shown under the header readout, by data source. Open-Meteo is credited in the footer only. */
    credits: { AccuWeather: "Powered by AccuWeather" } as Record<string, string>,
    attribution: { label: "Weather and air-quality data: Open-Meteo.com", href: "https://open-meteo.com/" },
  },

  myla311: {
    web: "https://myla311.lacity.gov/",
    phoneLabel: "Dial 311 or (213) 473-3231",
    phoneHref: "tel:311",
    email: "311@lacity.org",
  },

  /**
   * District representation notice. OFF by default.
   * Turn on only when the Office of the City Clerk has published information about
   * an actual vacancy or transition; paste the Clerk's wording and URL, and record the date.
   */
  representationNotice: {
    enabled: false,
    heading: "District 4 representation",
    body: "",
    linkLabel: "Read the City Clerk's information",
    href: "",
    verifiedAt: "",
    source: "Office of the City Clerk",
  },

  cityClerk: {
    heading: "Looking for elections, Council records, and public meetings information?",
    body: "The Office of the City Clerk administers City elections and keeps the official record of City Council actions, including Council files, agendas, and votes.",
    links: [
      { label: "Office of the City Clerk", href: "https://clerk.lacity.gov/" },
      { label: "City elections", href: "https://clerk.lacity.gov/clerk-services/elections" },
      { label: "Search Council files", href: "https://cityclerk.lacity.org/lacityclerkconnect/" },
    ],
  },

  legal: [
    { label: "Disclaimer", href: "https://disclaimer.lacity.gov/disclaimer.htm" },
    { label: "Privacy Policy", href: "https://disclaimer.lacity.gov/privacy.htm" },
    { label: "Accessibility Statement", href: "https://disclaimer.lacity.gov/accessibility.htm" },
  ],

  districtMap: {
    embedUrl: "https://www.google.com/maps/d/embed?mid=1qsyjCXVQLPfZpXy-bQCkGai4nr3lFy_h",
    viewerUrl: "https://www.google.com/maps/d/viewer?mid=1qsyjCXVQLPfZpXy-bQCkGai4nr3lFy_h",
    /** City address lookup. It reads an address from the URL fragment: …/#<address> pre-fills the field and runs the search. */
    lookupUrl: "https://neighborhoodinfo.lacity.gov/",
  },
} as const;

export type Site = typeof site;
