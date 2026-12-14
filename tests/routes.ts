/** Every route required by the brief. Kept as plain data so tests and the link checker share it. */
export const requiredRoutes = [
  "/", "/city-services/", "/topics-resources/", "/neighborhoods/", "/district-4/", "/need-help/",
  "/neighborhood/encino/", "/neighborhood/hollywood-hollywood-hills/", "/neighborhood/los-feliz-silver-lake/", "/neighborhood/reseda/", "/neighborhood/sherman-oaks-van-nuys/", "/neighborhood/studio-city-cahuenga-pass/",
  "/initiative/environment/", "/initiative/governance-reform/", "/initiative/homelessness/", "/initiative/homelessness-data-accountability/", "/initiative/housing-renters/", "/initiative/parks/", "/initiative/public-safety/", "/initiative/renters-rights/", "/initiative/small-business/", "/initiative/transit-mobility/",
  "/city-service/for-residents/", "/city-service/for-businesses/", "/city-service/emergency-services/",
  "/sign-up/", "/grant-requests/", "/transit-traffic-safety-requests/", "/scheduling-requests/",
  "/immigrant-rights-resources/", "/wildfire-recovery-resources/", "/hollywood-hills-tourism/", "/forest-lawn-dr-safety-mobility-project/", "/valley-lariverway-project/",
  "/search/", "/site-map/", "/photo-credits/", "/faq/",
];

/** News & Events pages, hidden while site.newsEventsEnabled is false: they must return 404 and nothing may link to them. */
export const hiddenRoutes = ["/news/", "/events/", "/event/clockshop-night-hike/", "/press-releases/", "/newsletters/"];

/** One page per template, for accessibility and layout checks. */
export const templates = [
  "/", "/city-services/", "/city-service/emergency-services/", "/topics-resources/", "/initiative/renters-rights/", "/neighborhoods/",
  "/neighborhood/studio-city-cahuenga-pass/", "/district-4/",
  "/need-help/", "/grant-requests/", "/transit-traffic-safety-requests/", "/wildfire-recovery-resources/", "/search/?q=parking", "/search/?q=zzzzqqq", "/site-map/", "/faq/", "/this-page-does-not-exist/",
];
