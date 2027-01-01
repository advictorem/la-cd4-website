import { test, expect } from "./fixtures";
import { requiredRoutes, templates, hiddenRoutes } from "./routes";
import { site } from "../content/site";

test.describe("routes", () => {
  for (const route of requiredRoutes) {
    test(`renders ${route}`, async ({ page }) => {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("main#main")).toBeVisible();
      expect((await page.title()).length).toBeGreaterThan(10);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{20,}/);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    });
  }

  test("unknown path returns the designed 404", async ({ page }) => {
    const res = await page.goto("/this-page-does-not-exist/");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("search").first()).toBeVisible();
  });

  test("legacy paths redirect to their neutral replacements", async ({ page }) => {
    await page.goto("/initiatives/");
    await expect(page).toHaveURL(/\/topics-resources\/$/);
    await page.goto("/meet-nithya/");
    await expect(page).toHaveURL(/\/district-4\/$/);
  });
});

test.describe("staging protections", () => {
  test("noindex header, meta and robots.txt", async ({ page, request }) => {
    const res = await page.goto("/");
    expect(res?.headers()["x-robots-tag"]).toContain("noindex");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/Disallow: \/\s*$/m);
  });
  test("security headers are present", async ({ request }) => {
    const h = (await request.get("/")).headers();
    expect(h["content-security-policy"]).toContain("default-src 'self'");
    expect(h["x-content-type-options"]).toBe("nosniff");
  });
});

test.describe("navigation", () => {
  test("five primary sections (News & Events hidden), each with a landing page", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Primary" });
    const buttons = nav.locator(".site-nav__btn");
    await expect(buttons).toHaveCount(5);
    await expect(buttons).toHaveText([/City Services/, /Topics & Resources/, /Neighborhoods/, /About CD4/, /Contact/]);
    // About CD4 no longer lists the City's district finder or the City Clerk.
    await page.locator("#nav-btn-about").click();
    await expect(page.locator("#nav-panel-about")).not.toContainText(/Find your Council District|Office of the City Clerk/);
    await page.keyboard.press("Escape");
    // Neighborhoods lists its six pages in one column and has no "All" link; its landing page is linked from the home page and breadcrumbs.
    await page.locator("#nav-btn-neighborhoods").click();
    await expect(page.locator("#nav-panel-neighborhoods a")).toHaveCount(6);
    await expect(page.locator("#nav-panel-neighborhoods .site-nav__overview")).toHaveCount(0);
    await expect(page.locator("#nav-panel-neighborhoods .site-nav__group")).toHaveCount(1);
    await page.keyboard.press("Escape");
    for (const id of ["services", "topics", "about", "contact"]) {
      await page.locator(`#nav-btn-${id}`).click();
      const overview = page.locator(`#nav-panel-${id} .site-nav__overview`);
      await expect(overview).toBeVisible();
      const href = await overview.getAttribute("href");
      expect((await page.request.get(href!)).status()).toBe(200);
      await page.keyboard.press("Escape");
    }
  });

  test("dropdowns work from the keyboard: open, move, Escape returns focus", async ({ page }) => {
    await page.goto("/district-4/");
    const btn = page.locator("#nav-btn-topics");
    await btn.focus();
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");
    await expect(btn).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#nav-panel-topics")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.locator("#nav-panel-topics .site-nav__overview")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#nav-panel-topics a").nth(1)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator("#nav-panel-topics")).toBeHidden();
    await expect(btn).toBeFocused();
    // Tabbing past the navigation closes an open panel.
    await page.locator("#nav-btn-contact").click();
    await expect(page.locator("#nav-panel-contact")).toBeVisible();
    await page.locator("main a").first().focus();
    await expect(page.locator("#nav-panel-contact")).toBeHidden();
  });

  test("skip link is first in the tab order and moves focus to main", async ({ page }) => {
    await page.goto("/topics-resources/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  test("mobile menu is a real disclosure", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/neighborhoods/");
    const toggle = page.getByRole("button", { name: "Menu" });
    await expect(page.locator("#primary-nav")).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.locator("#nav-btn-neighborhoods").click();
    await page.getByRole("link", { name: "Reseda" }).first().click();
    await expect(page).toHaveURL(/\/neighborhood\/reseda\/$/);
    await expect(page.locator("#primary-nav")).toBeHidden(); // closes after navigation
    await toggle.click();
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
  });

  test("current section is exposed in the navigation", async ({ page }) => {
    await page.goto("/initiative/parks/");
    await expect(page.locator("#nav-btn-topics")).toContainText("current section");
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).locator("[aria-current=page]")).toHaveText("Parks & Recreation");
  });
});

test.describe("search", () => {
  test("finds text that only appears in a page body, with a snippet", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("search", { name: "Search Council District 4" }).getByRole("searchbox").fill("Kawé’nga");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/search\/\?q=/);
    await expect(page.getByRole("status").first()).toContainText("result");
    const first = page.locator(".results li").first();
    await expect(first.getByRole("link")).toHaveText("Studio City & Cahuenga Pass");
    await expect(first.locator("mark").first()).toBeVisible();
  });
  test("ranks the obvious page first for common tasks", async ({ page }) => {
    for (const [q, title] of [["rent increase eviction", "Renter Rights & Assistance"], ["brush clearance", "Public Safety & Preparedness"], ["grant", "Grant requests"], ["governance reform", "City Government & Transparency"]]) {
      await page.goto(`/search/?q=${encodeURIComponent(q)}`);
      await expect(page.locator(".results li").first().getByRole("link"), q).toHaveText(title);
    }
  });
  test("every result links to a page that exists", async ({ page, request }) => {
    await page.goto("/search/?q=city");
    const hrefs = await page.locator(".results h2 a").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
    expect(hrefs.length).toBeGreaterThan(5);
    for (const h of hrefs) expect((await request.get(h)).status(), h).toBe(200);
  });
  test("no-results state is announced and offers next steps", async ({ page }) => {
    await page.goto("/search/?q=zzzzqqq");
    await expect(page.getByRole("status").first()).toHaveText(/No results for/);
    await expect(page.getByRole("heading", { name: "Try a different search" })).toBeVisible();
  });
  test("header search works from an inner page", async ({ page }) => {
    await page.goto("/district-4/");
    const toggle = page.locator(".search-toggle--nav");
    await toggle.focus();
    await page.keyboard.press("Enter");
    const box = page.getByRole("search", { name: "Site search" }).getByRole("searchbox");
    await expect(box).toBeFocused(); // focus moves into the field when the panel opens
    await expect(toggle).toHaveText("Close search"); // shows "Close" (hidden " search" completes the name)
    await expect(box).toHaveAttribute("placeholder", "Search services, topics, neighborhoods"); // same prompt as the home hero
    await page.keyboard.press("Escape");
    await expect(page.locator("#site-search-panel")).toBeHidden();
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveText("Search");
    await toggle.click();
    await box.fill("library");
    await page.keyboard.press("Enter");
    await expect(page.locator(".results li").first()).toBeVisible();
  });
  test("search button is available on small screens too", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/faq/");
    await page.locator(".search-toggle--masthead").click();
    await page.getByRole("search", { name: "Site search" }).getByRole("searchbox").fill("parking");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/search\/\?q=parking/);
  });
});

test.describe("forms keep their existing platforms", () => {
  test("this site posts no form data anywhere except its own search", async ({ page }) => {
    for (const route of ["/need-help/", "/sign-up/", "/grant-requests/", "/transit-traffic-safety-requests/", "/scheduling-requests/"]) {
      await page.goto(route);
      const actions = await page.locator("form").evaluateAll((fs) => fs.map((f) => f.getAttribute("action")));
      expect(actions.every((a) => a === "/search/" || a === null), route).toBe(true); // email forms post to /api/forms by script, never to another site
    }
    await expect(page.locator("main input:not([type=search]), main textarea, main select")).toHaveCount(0); // scheduling: hand-off only
  });
  test("assistance form validates, then emails the district inbox through the email service", async ({ page, request }) => {
    test.skip(!!process.env.BASE_URL, "uses the local stand-in for the email service");
    const before = (await (await request.get("http://127.0.0.1:3199/sent")).json()).length;
    await page.goto("/need-help/");
    await expect(page.locator("main iframe")).toHaveCount(0);
    const form = page.getByRole("form", { name: "Request assistance form" });
    const send = form.getByRole("button", { name: "Send to the district office" });
    await expect(form).toContainText("at contactCD4@lacity.org."); // only sign-ups go to the caretaker inbox
    await send.click();
    const summary = form.getByRole("alert");
    await expect(summary).toBeFocused();
    await expect(summary.locator("li")).toHaveCount(5); // topic, first name, email, unhoused, message
    for (const f of [/^Last name/, /^Phone/]) await expect(form.getByLabel(f)).not.toHaveAttribute("required", ""); // optional on every form
    await expect(summary).toContainText("Tell us how we can help.");
    await expect(summary).toContainText("Choose what you need help with.");
    await expect(form.getByLabel(/^First name/)).toHaveAttribute("aria-invalid", "true");
    await form.getByLabel(/How can we assist you/).selectOption("Request a Certificate");
    await form.getByLabel(/^First name/).fill("Test");
    await form.getByLabel(/^Last name/).fill("Person");
    await form.getByLabel(/^Email/).fill("not-an-email");
    await form.getByLabel(/^Phone/).fill("213-555-0100");
    await form.getByRole("radio", { name: "No" }).check();
    await form.getByLabel(/How can we help/).fill("Line one\nLine two & <b>more</b>");
    await send.click();
    await expect(summary).toContainText("Enter an email address like name@example.com.");
    await form.getByLabel(/^Email/).fill("test@example.com");
    await send.click();
    await expect(form.getByRole("status")).toContainText("Your message was sent to the district office.");
    await expect(form.getByLabel(/^First name/)).toHaveValue(""); // cleared after sending
    // Other tests run in parallel, so pick out this form's message.
    const sent = (await (await request.get("http://127.0.0.1:3199/sent")).json()).slice(before).filter((x: { subject: string }) => x.subject.includes("Request assistance"));
    expect(sent).toHaveLength(1);
    const m = sent[0];
    expect(m.auth).toBe("Bearer test-key");
    expect(m.to).toEqual(["test-inbox@example.com"]); // FORMS_TO; the form's own inbox when unset
    expect(m.subject).toBe("CD4 website: Request assistance form (/need-help/)");
    expect(m.reply_to).toBe("test@example.com");
    for (const line of ["Form: Request assistance", "How can we assist you?: Request a Certificate", "First name: Test", "Currently unhoused?: No"]) expect(m.text).toContain(line);
    expect(m.html).toContain("&lt;b&gt;more&lt;/b&gt;"); // answers are escaped in the HTML email
  });
  test("the form says so when the email service fails, and offers the email app instead", async ({ page }) => {
    test.skip(!!process.env.BASE_URL, "uses the local stand-in for the email service");
    await page.goto("/sign-up/");
    const form = page.getByRole("form", { name: "Sign up for updates form" });
    await form.getByLabel(/^First name/).fill("force-fail");
    await form.getByLabel(/^Email/).fill("test@example.com");
    await form.getByRole("button", { name: "Sign up" }).click();
    const status = form.getByRole("status");
    await expect(status).toContainText("Your message could not be sent just now.");
    await expect(status).not.toContainText("was sent");
    await expect(status.getByRole("link", { name: "send it from your email app" })).toHaveAttribute("href", /^mailto:cd4caretaker@lacity\.org\?subject=CD4%20website%3A%20Sign%20up%20for%20updates%20form/);
  });
  test("without an email service key, the form opens the email app and does not claim it was sent", async ({ page }) => {
    await page.route("**/api/forms/", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"ok":false,"reason":"not-configured"}' }));
    await page.goto("/sign-up/");
    const form = page.getByRole("form", { name: "Sign up for updates form" });
    await form.getByLabel(/^First name/).fill("Ana");
    await form.getByLabel(/^Email/).fill("ana@example.com");
    await form.getByRole("button", { name: "Sign up" }).click();
    const status = form.getByRole("status");
    await expect(status).toContainText("Press Send in your email app to send it.");
    await expect(status).not.toContainText("was sent");
  });
  test("the email route rejects bad input, and quietly drops bot submissions", async ({ request }) => {
    test.skip(!!process.env.BASE_URL, "uses the local stand-in for the email service");
    const before = (await (await request.get("http://127.0.0.1:3199/sent")).json()).length;
    expect((await request.post("/api/forms/", { data: { form: "nope", values: {} } })).status()).toBe(400);
    expect((await request.post("/api/forms/", { data: { form: "signup", values: {} } })).status()).toBe(422); // first name required
    expect((await request.post("/api/forms/", { data: { form: "signup", values: { firstName: "A" } } })).status()).toBe(422); // email required
    expect((await request.post("/api/forms/", { data: { form: "signup", values: { firstName: "A", email: "bad" } } })).status()).toBe(422);
    expect((await request.post("/api/forms/", { data: { form: "signup", website: "spam.example", values: { firstName: "Bot" } } })).status()).toBe(200);
    const big = "x".repeat(25_000);
    expect((await request.post("/api/forms/", { data: { form: "signup", values: { firstName: big } } })).status()).toBe(413);
    const after = (await (await request.get("http://127.0.0.1:3199/sent")).json()).slice(before);
    expect(after.filter((x: { text: string }) => /First name: (A|Bot)\n/.test(x.text))).toHaveLength(0); // nothing sent
  });
  test("sign-up form: first name and email are required, and side-by-side fields line up", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/sign-up/");
    const form = page.getByRole("form", { name: "Sign up for updates form" });
    await expect(form.getByLabel(/^Email/)).toHaveAttribute("type", "email");
    await expect(page.locator("main iframe")).toHaveCount(0);
    await expect(form.locator("[required]")).toHaveCount(2);
    await expect(form.getByLabel(/^First name/)).toHaveAttribute("required", "");
    await expect(form.getByLabel(/^Email/)).toHaveAttribute("required", "");
    await expect(form.getByLabel(/^Last name/)).not.toHaveAttribute("required", "");
    // A password manager may inject an element into one field; the row must stay level.
    await form.locator(".mailform__field").first().evaluate((f) => { const d = document.createElement("div"); d.style.height = "30px"; f.appendChild(d); });
    for (const [a, b] of [["First name", "Last name"], ["Email", "Phone"]]) {
      const la = form.getByLabel(new RegExp(`^${a}`)), lb = form.getByLabel(new RegExp(`^${b}`));
      await expect(la).toBeVisible(); await expect(lb).toBeVisible();
      const [ba, bb] = [(await la.boundingBox())!, (await lb.boundingBox())!];
      expect(Math.abs(ba.y - bb.y), `${a}/${b} top`).toBeLessThan(1);
      expect(Math.abs(ba.height - bb.height), `${a}/${b} height`).toBeLessThan(1);
    }
  });
  test("grant page states the program is on hold and offers no application", async ({ page }) => {
    await page.goto("/grant-requests/");
    await expect(page.getByText("Applications are not open")).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: /apply/i })).toHaveCount(0);
  });
  test("scheduling and traffic pages hand off to the original endpoints", async ({ page }) => {
    await page.goto("/scheduling-requests/");
    await expect(page.getByRole("link", { name: /Open the scheduling form/ })).toHaveAttribute("href", /docs\.google\.com\/forms\/d\/e\/1FAIpQLSfh8udXoy8vyqGAseAacWXOW76hDEVASX1DKCYQhYRe0YPCXQ/);
    await page.goto("/transit-traffic-safety-requests/");
    await expect(page.locator("main").getByRole("link", { name: /Open MyLA311/ }).first()).toHaveAttribute("href", "https://myla311.lacity.gov/");
  });
});

test.describe("events", () => {
  test.skip(!site.newsEventsEnabled, "News & Events section is hidden");
  test("list is the default; calendar is available; empty dates are not interactive", async ({ page }) => {
    await page.goto("/events/");
    await expect(page.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: "Past events" })).toBeVisible();
    await page.getByRole("button", { name: "Calendar" }).click();
    const cal = page.locator(".cal");
    await expect(cal.getByRole("table")).toBeVisible();
    // Only cells with events contain links; no buttons inside the grid.
    await expect(cal.locator("td button")).toHaveCount(0);
    const cells = await cal.locator("td:not([data-out])").count();
    const linked = await cal.locator("td:has(a)").count();
    expect(linked).toBeLessThan(cells);
    await expect(cal.getByRole("status")).toContainText(/listed for/);
    await cal.getByRole("button", { name: /Previous/ }).click();
    await expect(cal.getByRole("status")).toContainText(/listed for/);
  });
  test("every listed event comes from the captured source data", async ({ page }) => {
    await page.goto("/events/");
    const links = page.locator(".event-list h3 a");
    expect(await links.count()).toBeGreaterThan(0);
    await links.first().click();
    await expect(page.getByRole("link", { name: /View original listing/ })).toHaveAttribute("href", /^https:\/\/cd4\.lacity\.gov\/event\//);
  });
});

test.describe("content rules", () => {
  test("no former-officeholder branding or first-person office language outside the archive", async ({ page }) => {
    test.setTimeout(180_000);
    const archive = ["/press-releases/", "/newsletters/", "/news/"];
    for (const route of requiredRoutes.filter((r) => !archive.includes(r) && !r.startsWith("/search"))) {
      await page.goto(route);
      // "Contact Our Office" is an approved FAQ category title; other first-person office language is still disallowed.
      // The caretaker's signed letter on the home page is approved first-person copy (client, Dec 31, 2026) and is checked separately.
      const letter = await page.locator("section.caretaker").count() ? await page.locator("section.caretaker").innerText() : "";
      const text = (await page.locator("body").innerText()).replace(letter, "").replace(/councilmember-nithyaraman/g, "").replace(/Contact Our Office/gi, "");
      expect(text, route).not.toMatch(/\bRaman\b|\bNithya\b|\bmy office\b|\bour office\b|\bI look forward\b/i);
    }
  });
  test("representation notice is off by default", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".rep-notice")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/vacan/i);
  });
  test("share control copies the current URL and announces it", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/initiative/parks/");
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.locator(".share__status")).toHaveText("URL link copied to clipboard");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/initiative\/parks\/$/);
    await expect(page.getByRole("link", { name: "Email" })).toHaveAttribute("href", /^mailto:\?subject=/);
    await expect(page.locator(".share").getByRole("button", { name: /More/ })).toHaveCount(0);
  });
});

test.describe("home page sections", () => {
  test("greeting, actions, and section order", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Welcome to the\s*Council District 4\s*Information Hub/);
    await expect(page.locator(".hero .eyebrow")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Get in Touch With Us" })).toHaveAttribute("href", "/need-help/");
    const report = page.getByRole("link", { name: /Report a City Issue/ });
    await expect(report).toHaveAttribute("href", "https://myla311.lacity.gov/");
    await expect(report.locator("img")).toHaveAttribute("src", /myla311-logo/);
    const h2 = await page.locator("main h2").allTextContents();
    expect(h2.map((t) => t.trim()).filter((t) => t !== "Accessibility options")).toEqual(["Quick Resource Links", "Meet Your CD4 Caretaker", "Am I in District 4?", "Topics & Resources", "Explore Your Neighborhood", "Community Updates", "Looking for elections, Council records, and public meetings information?", "Contact & Stay Connected", "Frequently Asked Questions"]);
  });
  test("topics are a cluster of ten buttons without descriptions", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".pills .pill")).toHaveCount(10);
    await expect(page.locator(".pills p")).toHaveCount(0);
  });
  test("neighborhood tiles have photos and show only the name at 36px", async ({ page }) => {
    await page.goto("/");
    const tiles = page.locator(".tile");
    await expect(tiles).toHaveCount(6);
    await expect(tiles.locator("p")).toHaveCount(0); // names only
    await expect(tiles.locator("h3").first()).toHaveCSS("font-size", "36px");
    for (const img of await tiles.locator("img").all()) { await img.scrollIntoViewIfNeeded(); await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0); }
    await page.goto("/neighborhood/reseda/");
    await expect(page.locator(".page-header--photo")).toHaveCSS("background-image", /reseda-v2\.webp/);
    await expect(page.getByText(/Header photo:/)).toHaveCount(0); // credits live on the Photo credits page
    await expect(page.locator('footer a[href="/photo-credits/"]')).toHaveCount(0); // hidden from the footer, page kept
    await page.goto("/photo-credits/");
    await expect(page.locator("main")).toContainText("Supplied by the project owner");
    await expect(page.locator("main")).not.toContainText("Community group meeting"); // licensed by the owner; no credit at their request
    await expect(page.locator("main")).toContainText("CC0");
    await page.goto("/");
    const a11y = page.getByRole("button", { name: /Accessibility/ }); // icon only: no pill, name kept for assistive tech
    expect((await a11y.boundingBox())!.width).toBeLessThanOrEqual(48);
    await expect(a11y).toHaveCSS("border-top-width", "0px");
  });
  test("community updates list four updates, with no See all link while News & Events is hidden", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".latest__item")).toHaveCount(4);
    await expect(page.getByRole("link", { name: "See all" })).toHaveCount(0);
    await expect(page.locator("#events-title")).toHaveCount(0); // home Events section disabled
  });
  test("address check opens the City lookup in a small window with the address filled in", async ({ page }) => {
    await page.addInitScript(() => { (window as unknown as { __opened: unknown[] }).__opened = []; window.open = (...a: unknown[]) => { (window as unknown as { __opened: unknown[] }).__opened.push(a); return { focus() {} } as unknown as Window; }; });
    await page.goto("/");
    const form = page.locator(".address-check");
    await form.getByRole("button", { name: "Check" }).click();
    await expect(form.getByRole("alert")).toContainText("Enter a street address"); // empty field: nothing opens
    expect(await page.evaluate(() => (window as unknown as { __opened: unknown[] }).__opened.length)).toBe(0);
    await form.getByLabel("Street address").fill("200 N Spring St, Los Angeles");
    await page.keyboard.press("Enter");
    const opened = await page.evaluate(() => (window as unknown as { __opened: string[][] }).__opened);
    expect(opened).toHaveLength(1);
    expect(opened[0][0]).toBe("https://neighborhoodinfo.lacity.gov/#200%20N%20Spring%20St%2C%20Los%20Angeles");
    expect(opened[0][2]).toMatch(/popup=yes,width=560,height=760/);
    await expect(page).toHaveURL(/\/$/); // still on the home page
    await expect(page.getByRole("link", { name: /View the district map/ })).toHaveCount(0);
    expect(await page.locator("form.address-check").getAttribute("action")).toBeNull(); // nothing is posted to this site
  });
  test("FAQ: three categories on the home page, with a button to the full FAQ page in About", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".faq-cat .section-label")).toHaveText(["Housing", "Safety", "Contact Our Office"]);
    // Category labels use the same style as the "Quick Resource Links" label.
    const style = (sel: string) => page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return [c.fontSize, c.fontWeight, c.textTransform, c.letterSpacing, c.color].join("|"); });
    expect(await style(".faq-cat .section-label")).toBe(await style("#quick-title"));
    const first = page.locator(".faq__item").first();
    await expect(first.locator(".faq__answer")).toBeHidden();
    await first.locator("summary").click();
    await expect(first.locator(".faq__answer")).toBeVisible();
    const homeCount = await page.locator(".faq__item").count();
    await page.getByRole("link", { name: "Read more FAQs" }).click();
    await expect(page).toHaveURL(/\/faq\/$/);
    await expect(page.locator("main h2").filter({ hasText: /^(Housing|Safety|Contact Our Office)$/ })).toHaveCount(3);
    expect(await page.locator(".faq__item").count()).toBeGreaterThan(homeCount);
    await expect(page.locator("#nav-btn-about")).toContainText("current section");
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText("About CD4");
    await page.locator("#nav-btn-about").click();
    await expect(page.locator("#nav-panel-about").getByRole("link", { name: "Frequently asked questions" })).toHaveAttribute("href", "/faq/");
  });
  test("footer lists every social network with a named, single-color logo", async ({ page }) => {
    await page.goto("/district-4/");
    const links = page.locator(".site-footer__social a");
    await expect(links).toHaveCount(5);
    for (const n of ["Instagram", "Facebook", "X", "TikTok", "Bluesky"]) await expect(page.getByRole("link", { name: `Council District 4 on ${n} (external site, opens in a new tab)` })).toBeVisible();
    await expect(links.first().locator("svg")).toHaveAttribute("fill", "currentColor");
  });
  test("tiles no longer carry colored edge bars", async ({ page }) => {
    await page.goto("/");
    for (const sel of [".quick__item", ".tile"]) {
      const b = await page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return [c.borderLeftWidth, c.borderTopWidth]; });
      expect(parseFloat(b[0]), sel).toBeLessThanOrEqual(1);
      expect(parseFloat(b[1]), sel).toBeLessThanOrEqual(1);
    }
    await page.goto("/topics-resources/");
    expect(await page.locator(".card--topic").first().evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe("1px");
  });
});

test.describe("weather widget", () => {
  test("shows temperature and air quality, is not a link, and credits the real data source", async ({ page }) => {
    await page.route("**/api/weather/", (r) => r.fulfill({ json: { tempF: 62, condition: "Clear", kind: "clear", isDay: false, aqi: 41, aqiCategory: "Good", source: "AccuWeather" } }));
    await page.goto("/district-4/");
    const w = page.getByRole("group", { name: "Current weather and air quality" });
    await expect(w).toContainText("62°");
    await expect(w).toContainText("AQI 41");
    await expect(w).not.toContainText("Encino");
    await expect(w.locator("a")).toHaveCount(0);
    await expect(page.locator("a.weather")).toHaveCount(0);
    await expect(w.locator(".weather__credit")).toHaveText("Powered by AccuWeather");
    await expect(w.locator("svg").first()).toHaveAttribute("fill", "none"); // line icon
    // The header never claims AccuWeather when another service supplied the reading.
    await page.route("**/api/weather/", (r) => r.fulfill({ json: { tempF: 60, condition: "Cloudy", kind: "cloud", isDay: true, aqi: null, aqiCategory: null, source: "Open-Meteo" } }));
    await page.reload();
    await expect(page.locator(".weather__credit")).toHaveCount(0); // Open-Meteo is credited in the footer only
    await expect(page.locator(".site-footer")).toContainText("Open-Meteo");
  });
  test("renders nothing when the source is unavailable", async ({ page }) => {
    await page.route("**/api/weather/", (r) => r.fulfill({ status: 503, json: { error: "unavailable" } }));
    await page.goto("/district-4/");
    await expect(page.locator(".weather")).toBeEmpty();
  });
  test("live route returns a real reading or an honest 503", async ({ request }) => {
    const res = await request.get("/api/weather/");
    expect([200, 503]).toContain(res.status());
    if (res.status() === 200) { const j = await res.json(); expect(typeof j.tempF).toBe("number"); expect(j.tempF).toBeGreaterThan(-20); expect(j.tempF).toBeLessThan(130); }
  });
});

test.describe("accessibility menu", () => {
  test("options apply, persist across pages, and reset", async ({ page }) => {
    await page.goto("/district-4/");
    const toggle = page.getByRole("button", { name: /Accessibility/ });
    await toggle.click();
    const panel = page.getByRole("group", { name: "Accessibility options" });
    const base = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    await panel.getByRole("button", { name: "Larger text" }).click();
    expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))).toBeCloseTo(base * 1.25, 1);
    await panel.getByRole("switch", { name: /High contrast/ }).click();
    await panel.getByRole("switch", { name: /Underline links/ }).click();
    await panel.getByRole("switch", { name: /Pause motion/ }).click();
    await expect(panel.getByRole("switch", { name: /High contrast/ })).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
    expect(await page.locator("main a").first().evaluate((a) => getComputedStyle(a).textDecorationLine)).toContain("underline");
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(toggle).toBeFocused();
    await page.goto("/events/"); // preferences carry over
    await expect(page.locator("html")).toHaveAttribute("data-text", "larger");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: /Accessibility/ }).click();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-text", /.+/);
    await expect(page.locator("html")).not.toHaveAttribute("data-contrast", /.+/);
  });
  test("pause motion stops the hero parallax; otherwise the photo moves slower than the page", async ({ page }) => {
    await page.goto("/");
    const y = () => page.locator(".hero__bg").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42);
    await page.evaluate(() => window.scrollTo(0, 300));
    await expect.poll(y).toBeGreaterThan(50);
    expect(await y()).toBeLessThan(300); // slower than the scroll itself
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole("button", { name: /Accessibility/ }).click();
    await page.getByRole("switch", { name: /Pause motion/ }).click();
    await page.keyboard.press("Escape");
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.waitForTimeout(200);
    expect(await y()).toBe(0);
  });
});

test.describe("top bar and header tools", () => {
  test("City bar matches the official bar: identity text and two outlined links, nothing else", async ({ page }) => {
    await page.goto("/");
    const bar = page.getByRole("navigation", { name: "City of Los Angeles" });
    await expect(bar).toContainText("An Official Website of the City of Los Angeles");
    await expect(bar.getByRole("link")).toHaveText([/An Official Website/, "City Services", "City Directory"]);
    await expect(bar).not.toContainText(/Sign Up|Windstorm|Language/);
    await expect(bar).toHaveCSS("background-color", "rgb(15, 41, 64)");
    await expect(bar).toHaveCSS("font-size", "12px");
    await expect(bar).toHaveCSS("font-family", /Open Sans/);
    expect((await bar.boundingBox())!.height).toBe(47);
    await expect(bar.getByRole("link", { name: "City Directory" })).toHaveCSS("border-top-color", "rgb(167, 206, 236)");
  });
  test("language menu is an icon beside the accessibility icon and opens next to it", async ({ page }) => {
    await page.goto("/district-4/");
    const lang = page.getByRole("button", { name: "Select language" });
    const a11y = page.getByRole("button", { name: /Accessibility/ });
    const [lb, ab] = [(await lang.boundingBox())!, (await a11y.boundingBox())!];
    expect(lb.width).toBe(44);
    expect(Math.abs(lb.y - ab.y)).toBeLessThan(2);
    expect(ab.x - (lb.x + lb.width)).toBeLessThan(20); // adjacent
    await lang.click();
    const menu = page.locator(".lang__menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link")).toHaveCount(11);
    await expect(menu.getByRole("link", { name: "Español" })).toHaveAttribute("href", /translate\.google\.com\/translate\?sl=en&tl=es&u=/);
    const mb = (await menu.boundingBox())!;
    expect(mb.y).toBeGreaterThanOrEqual(lb.y + lb.height); // drops down from the icon
    expect(Math.abs(mb.x + mb.width - (lb.x + lb.width))).toBeLessThan(2); // aligned to the icon
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(lang).toBeFocused();
  });
  test.describe("with the City widget allowed", () => {
    test.use({ allowCityWidget: true });
    test("the City's own widget replaces the stand-in bar without moving the page", async ({ page }) => {
      await page.goto("/district-4/");
      const loaded = await page.locator('html[data-citynav="loaded"]').waitFor({ timeout: 15_000 }).then(() => true, () => false);
      test.skip(!loaded, "navbar.lacity.org was not reachable from the test environment");
      await expect(page.locator("#citybar-fallback")).toBeHidden();
      await expect(page.locator("#global_navbar_la_4324422")).toContainText("City Directory");
      expect((await page.locator(".site-header").boundingBox())!.y).toBeGreaterThanOrEqual(47);
    });
  });
});

test.describe("sign-up prompt", () => {
  test.use({ allowPrompt: true });
  test("appears about six seconds into a visit, follows the site branding, and stays closed once dismissed", async ({ page }) => {
    await page.goto("/");
    const dialog = page.getByRole("dialog");
    await page.waitForTimeout(4500);
    await expect(dialog).toBeHidden(); // not before six seconds
    await expect(dialog).toBeVisible({ timeout: 4000 });
    await expect(dialog.getByRole("heading", { level: 2 })).toHaveText("Be the first to know");
    await expect(dialog).toContainText("what’s happening in your neighborhood");
    await expect(dialog.getByRole("img", { name: /Traci Park, 4th District Caretaker/ })).toHaveAttribute("src", /cd4-caretaker-logo-horizontal-white\.svg/); // white version on the dark photo
    await expect(dialog.locator(".prompt__logo")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(dialog).toContainText("Your message goes to the district office at cd4caretaker@lacity.org."); // sign-ups only
    await expect(dialog.locator(".prompt__inner")).toHaveCSS("background-image", /cd4-hills-panorama/);
    // The form inside is the email sign-up form (opens the visitor's email app); no Indigov frame.
    await expect(dialog.locator("iframe")).toHaveCount(0);
    const form = dialog.getByRole("form", { name: "Sign up for updates form" });
    await expect(form.getByRole("button", { name: "Sign up" })).toHaveCSS("background-color", "rgb(234, 170, 0)"); // yellow
    await form.getByRole("button", { name: "Sign up" }).click();
    await expect(form.getByRole("alert")).toBeFocused(); // errors stay inside the dialog and in view
    await expect(form.getByRole("alert").locator("li")).toHaveText(["Enter your first name.", "Enter your email."]);
    expect((await form.getByRole("button", { name: "Sign up" }).boundingBox())!.y).toBeLessThan(900);
    await expect(dialog.getByRole("button", { name: "Close" })).toHaveText("Close"); // visible label beside the X
    await expect(dialog.getByText(/Maybe later|provided by Indigov/)).toHaveCount(0);
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await page.waitForTimeout(7500);
    await expect(dialog).toBeHidden(); // remembered
  });
  test("Escape closes it; the form is not built until it opens; it never opens on the sign-up page", async ({ page }) => {
    await page.goto("/faq/");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 20_000 });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("cd4-signup-prompt"))).not.toBeNull(); // the close event has been handled
    await page.evaluate(() => localStorage.removeItem("cd4-signup-prompt"));
    await page.goto("/district-4/");
    await expect(page.locator("dialog form")).toHaveCount(0); // the form is only built when the prompt opens
    await expect(dialog).toBeVisible({ timeout: 20_000 });
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await page.evaluate(() => localStorage.removeItem("cd4-signup-prompt"));
    await page.goto("/sign-up/");
    await page.waitForTimeout(7500);
    await expect(dialog).toBeHidden();
  });
});

test("home section titles share one size and weight; quick-link hover has no white icon box", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  for (const name of ["Topics & Resources", "Explore Your Neighborhood", "Community Updates", "Contact & Stay Connected", "Frequently Asked Questions"]) {
    const h = page.getByRole("heading", { level: 2, name, exact: true });
    await expect(h).toHaveCSS("font-size", "48px");
    await expect(h).toHaveCSS("font-weight", "400");
    await expect(h).toHaveCSS("line-height", "55.008px");
  }
  await expect(page.locator("main")).not.toContainText("public safety contacts for each part of the district");
  const item = page.locator(".quick__item").first();
  await item.hover();
  await expect(item.locator(".quick__icon")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("the MyLA311 box matches the neighborhood pages on other templates", async ({ page }) => {
  for (const path of ["/city-service/for-residents/", "/initiative/renters-rights/", "/district-4/", "/faq/", "/wildfire-recovery-resources/"]) {
    await page.goto(path);
    const box = page.locator("main .report311");
    await expect(box, path).toHaveCount(1);
    await expect(box).toHaveCSS("background-color", "rgb(227, 241, 249)");
    await expect(box.locator("img")).toHaveAttribute("src", /myla311-logo/);
    await expect(box.getByRole("link", { name: /Open MyLA311/ })).toHaveAttribute("href", "https://myla311.lacity.gov/");
    await expect(box).toContainText("Or contact MyLA311 by dialing 311 or (213) 473-3231");
    await expect(page.locator("main .panel--navy")).toHaveCount(0);
    await expect(page.locator(".page-header svg")).toHaveCount(0); // no icon box beside page titles
  }
});

test.describe("phone layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test("search buttons are icon-only but keep their names", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator(".hero .site-search button");
    await expect(hero).toHaveAccessibleName("Search");
    expect((await hero.boundingBox())!.width).toBeLessThanOrEqual(60);
    await page.locator(".masthead .search-toggle").click();
    const panel = page.locator("#site-search-panel .site-search button");
    await expect(panel).toHaveAccessibleName("Search");
    expect((await panel.boundingBox())!.width).toBeLessThanOrEqual(60);
  });
  test("two actions stay fixed to the bottom of the screen", async ({ page }) => {
    await page.goto("/neighborhood/encino/");
    const bar = page.getByRole("navigation", { name: "Quick actions" });
    const office = bar.getByRole("link", { name: "Contact District Office" });
    await expect(office.locator("svg")).toHaveCount(1); // phone icon
    await expect(office.locator("svg")).toHaveCSS("color", "rgb(255, 255, 255)");
    const report = bar.getByRole("link", { name: /MyLA311 Report a City Issue/ });
    await expect(office).toHaveAttribute("href", "/need-help/");
    await expect(report).toHaveAttribute("href", "https://myla311.lacity.gov/");
    const check = async () => {
      const b = (await bar.boundingBox())!;
      expect(Math.round(b.y + b.height)).toBe(844);
      const [o, r] = [(await office.boundingBox())!, (await report.boundingBox())!];
      expect(Math.abs(o.y - r.y)).toBeLessThan(2); // side by side
      expect(o.height).toBeGreaterThanOrEqual(44);
    };
    await check();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await check();
    // The last line of the footer clears the bar.
    const last = (await page.locator(".site-footer").boundingBox())!;
    expect(last.y + last.height).toBeLessThanOrEqual((await bar.boundingBox())!.y + 1);
  });
  test("topics collapse to a short list with a show-all control", async ({ page }) => {
    await page.goto("/");
    const pills = page.locator("main .pills .pill");
    await expect(pills).toHaveCount(10);
    await expect(page.locator("main .pills .pill:visible")).toHaveCount(5);
    const more = page.getByRole("button", { name: "Show all 10 topics" });
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await more.click();
    await expect(page.locator("main .pills .pill:visible")).toHaveCount(10);
    await expect(page.getByRole("button", { name: "Show fewer topics" })).toHaveAttribute("aria-expanded", "true");
    const w = await pills.first().evaluate((e) => e.getBoundingClientRect().width);
    expect(w).toBeGreaterThan(300); // full-width rows
  });
});

test("desktop: no bottom action bar, all topic pills shown, search button keeps its label", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator(".mobile-actions")).toBeHidden();
  await expect(page.locator("main .pills .pill:visible")).toHaveCount(10);
  await expect(page.locator(".pills__more")).toBeHidden();
  await expect(page.locator(".hero .site-search__text")).toBeVisible();
});

test.describe("event pages", () => {
  test.skip(!site.newsEventsEnabled, "News & Events section is hidden");
  test("every event has a featured image, a facts card with short dates, and an RSVP control", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const { events } = await import("../content/events");
    expect(events.length).toBeGreaterThan(10);
    for (const e of events) {
      await page.goto(`/event/${e.slug}/`);
      const main = page.locator("main");
      const img = main.locator(".event-photo img");
      await expect(img, e.slug).toHaveCount(1);
      expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), e.slug).toBe(true);
      const facts = main.locator(".event-facts > div");
      await expect(facts).toHaveCount(3);
      expect(await facts.locator("dt").allTextContents()).toEqual(["Date", "Time", "Location"]);
      await expect(facts.nth(0).locator("dd")).toHaveText(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]{2} \d{1,2}, 20\d\d$/);
      await expect(facts.nth(1).locator("dd")).not.toContainText(/day,/); // the date is not repeated in the time cell
      // three cells in one row, separated by divider lines
      const ys = await facts.evaluateAll((els) => els.map((x) => Math.round(x.getBoundingClientRect().top)));
      expect(new Set(ys).size).toBe(1);
      await expect(facts.nth(1)).toHaveCSS("border-left-width", "1px");
      // every event in the captured data is in the past, so RSVP is shown closed and nothing links to an expired sign-up
      const rsvp = main.locator(".event-card__rsvp");
      await expect(rsvp.getByRole("button", { name: "RSVP closed" })).toBeDisabled();
      await expect(rsvp.locator("a")).toHaveCount(0);
    }
  });
  test("time strings are shortened consistently", async ({ page }) => {
    await page.goto("/event/clockshop-night-hike/");
    await expect(page.locator(".event-facts > div").nth(0).locator("dd")).toHaveText("Thu, Nov 12, 2026");
    await expect(page.locator(".event-facts > div").nth(1).locator("dd")).toHaveText("6:00 PM – 8:30 PM");
    await page.goto("/event/free-world-cup-community-watch-party/");
    await expect(page.locator(".event-facts > div").nth(1).locator("dd")).toHaveText("Doors at 4:00 PM Match at 6:00 PM");
  });
});

test("brand palette: navy headlines, nav and footer; teal buttons, links and active states; gold accents; City bar unchanged", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const navy = "rgb(16, 54, 66)", teal = "rgb(0, 122, 153)", gold = "rgb(234, 170, 0)", white = "rgb(255, 255, 255)";
  await expect(page.locator("#citybar-fallback")).toHaveCSS("background-color", "rgb(15, 41, 64)"); // top City bar stays its own blue
  await expect(page.locator(".site-header")).toHaveCSS("background-color", white);
  await expect(page.locator(".site-nav__btn").first()).toHaveCSS("color", navy);
  await page.locator(".site-nav__btn").first().click();
  await expect(page.locator(".site-nav__btn").first()).toHaveCSS("color", teal); // active state
  await page.keyboard.press("Escape");
  await expect(page.locator(".hero--photo")).toHaveCSS("background-color", navy);
  await expect(page.locator(".hero h1")).toHaveCSS("color", white);
  await expect(page.locator(".hero__post")).toHaveCSS("color", gold);
  const primary = page.locator(".hero .btn:not(.btn--secondary)").first();
  await expect(primary).toHaveCSS("background-color", teal);
  await expect(primary).toHaveCSS("color", white);
  await expect(page.locator("h2.section-title").first()).toHaveCSS("color", navy);
  await expect(page.locator(".quick__item").first()).toHaveCSS("background-color", white);
  await page.locator(".quick__item").first().hover();
  await expect(page.locator(".quick__item").first()).toHaveCSS("background-color", "rgb(223, 240, 244)"); // light teal
  await expect(page.locator(".contact-band")).toHaveCSS("background-color", teal); // Contact & Stay Connected is teal, not navy
  // Only the heading, intro and two buttons; the buttons sit on the right.
  const band = page.locator(".contact-band");
  await expect(band.locator("a")).toHaveCount(2);
  await expect(band.locator("h3")).toHaveCount(0);
  const hb = (await band.locator("h2").boundingBox())!, bb = (await band.locator(".btn-row").boundingBox())!;
  expect(bb.x).toBeGreaterThan(hb.x + hb.width);
  expect(bb.x + bb.width).toBeGreaterThan(1180);
  const footer = page.locator(".site-footer");
  await expect(footer).toHaveCSS("background-color", navy);
  await expect(footer.locator(".site-footer__top a").first()).toHaveCSS("color", white);
  // Photo headers and the pop-up use the navy overlay too, not the old blue.
  await page.goto("/neighborhood/reseda/");
  const overlay = await page.locator(".page-header--photo").evaluate((e) => getComputedStyle(e).backgroundImage);
  expect(overlay).toContain("rgba(16, 54, 66");
  expect(overlay).not.toContain("rgba(4, 24, 74");
  await page.goto("/scheduling-requests/");
  const notice = page.locator(".notice").first();
  if (await notice.count()) { await expect(notice).toHaveCSS("border-left-color", gold); await expect(notice).toHaveCSS("color", navy); }
  await page.goto("/city-service/emergency-services/");
  if (await page.locator('.notice[data-color="red"]').count()) await expect(page.locator('.notice[data-color="red"]').first()).not.toHaveCSS("border-left-color", gold);
});

test("home: caretaker letter sits above the District Checker, on white, with photo left and signature above the name", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const sec = page.locator("section.caretaker");
  await expect(sec).toHaveCSS("background-color", "rgb(255, 255, 255)");
  const h = sec.getByRole("heading", { level: 2, name: "Meet Your CD4 Caretaker" });
  await expect(h).toHaveCSS("font-size", "36px");
  await expect(h).toHaveCSS("line-height", "41px");
  await expect(h).toHaveCSS("font-weight", "600");
  await expect(h).toHaveCSS("letter-spacing", "-0.43px");
  await expect(h).toHaveCSS("color", "rgb(16, 54, 66)");
  for (const line of ["Hi, Council District 4. I’m Traci Park. The Council President has asked me to serve as the caretaker for CD4.", "My goal is straightforward.", "I look forward to meeting you, listening to your concerns, and getting to work.", "Sincerely,", "Your Council Caretaker"]) await expect(sec).toContainText(line);
  await expect(sec.locator(".caretaker__photo")).toHaveCSS("border-top-width", "0px");
  await expect(sec.locator(".caretaker__photo")).toHaveCSS("box-shadow", "none");
  const photo = (await sec.locator(".caretaker__photo").boundingBox())!, letter = (await sec.locator(".caretaker__letter").boundingBox())!;
  expect(photo.x + photo.width).toBeLessThan(letter.x); // photo on the left
  const sig = (await sec.locator(".caretaker__signature").boundingBox())!, name = (await sec.locator(".caretaker__name").boundingBox())!, close = (await sec.locator(".caretaker__close").boundingBox())!;
  expect(sig.y).toBeGreaterThan(close.y); expect(sig.y + sig.height).toBeLessThanOrEqual(name.y + 1); // signature between "Sincerely," and her name
  expect((await sec.boundingBox())!.y).toBeLessThan((await page.locator("#checker-title").boundingBox())!.y);
  expect(await sec.locator(".caretaker__photo img").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

test.describe("December 2026 changes", () => {
  test("News & Events pages are switched off and nothing links to them", async ({ page, request }) => {
    for (const r of hiddenRoutes) expect((await request.get(r)).status(), r).toBe(404);
    const linkSel = hiddenRoutes.map((r) => `a[href^="${r.replace(/clockshop-night-hike\/$/, "")}"]`).join(", ");
    for (const route of ["/", "/site-map/", "/wildfire-recovery-resources/", "/neighborhood/encino/"]) {
      await page.goto(route);
      await expect(page.locator(linkSel), route).toHaveCount(0);
    }
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).not.toMatch(/\/(news|events|event|press-releases|newsletters)\//);
    await page.goto("/search/?q=hike");
    await expect(page.locator(".results a[href^='/event/']")).toHaveCount(0);
  });
  test("header shows the caretaker logo, footer the City seal; Valley Office gone; small legal line; no staging banner", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const logo = page.locator(".wordmark img");
    await expect(logo).toHaveAttribute("src", /cd4-caretaker-logo-horizontal\.svg/);
    await expect(page.getByRole("link", { name: /Traci Park, 4th District Caretaker — home/ })).toBeVisible();
    const box = (await logo.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(76);
    expect(box.width / box.height).toBeGreaterThan(3); // not squashed into the old square seal box
    await expect(page.locator(".site-footer").getByRole("link", { name: "cd4caretaker@lacity.org" })).toHaveAttribute("href", "mailto:cd4caretaker@lacity.org");
    await expect(page.locator('img[src*="la-city-logo"]')).toHaveCount(0);
    expect(Math.round(box.height)).toBe(78);
    const edge = (await page.locator(".site-nav__btn").first().boundingBox())!.x;
    expect(Math.abs(box.x - edge)).toBeLessThan(24); // left edge lines up with the navigation
    const foot = page.locator(".site-footer__id img");
    await expect(foot).toHaveAttribute("src", /cd4-caretaker-logo-stacked-white\.svg/);
    await expect(foot).toHaveAttribute("alt", /Traci Park, 4th District Caretaker/);
    expect(Math.round((await foot.boundingBox())!.width)).toBe(190);
    // Phones: the logo is centered on its own row at the top.
    await page.setViewportSize({ width: 390, height: 844 });
    const m = (await logo.boundingBox())!;
    expect(Math.abs(m.x + m.width / 2 - 195)).toBeLessThan(2);
    expect(m.y).toBeLessThan((await page.locator(".masthead__tools").boundingBox())!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.locator("body")).not.toContainText(/Valley Office|13103 Ventura/);
    await expect(page.locator(".site-footer__legal")).toHaveCSS("font-size", "12px");
    await expect(page.locator(".staging-banner")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText("Staging preview");
  });
  test("no review-date or source-date footnotes; share control remains", async ({ page }) => {
    for (const route of ["/wildfire-recovery-resources/", "/initiative/parks/", "/district-4/", "/need-help/", "/faq/"]) {
      await page.goto(route);
      await expect(page.locator("main"), route).not.toContainText(/Page reviewed|Last reviewed|Content owner|Source information dated/);
      await expect(page.locator("main .share")).toHaveCount(1);
    }
  });
  test("About CD4 opens with the live district map under 'District boundaries'", async ({ page }) => {
    await page.goto("/district-4/");
    await expect(page.locator(".page-header")).not.toContainText("One of fifteen");
    const first = page.locator("main .container > section").first();
    await expect(first.getByRole("heading", { level: 2 })).toHaveText("District boundaries");
    await expect(first).toContainText("The City redraws Council district boundaries once every ten years. The current map was adopted by the City Council in December 2021 and took effect on January 1, 2022.");
    await expect(first.locator("iframe")).toHaveAttribute("src", /google\.com\/maps/);
    await expect(page.getByRole("button", { name: /Load the map/ })).toHaveCount(0);
    expect(await page.getByRole("heading", { name: "District boundaries" }).count()).toBe(1);
  });
  test("FAQ answers who oversees Council District 4, without links", async ({ page }) => {
    await page.goto("/faq/");
    const panel = page.locator("details.faq__item", { has: page.locator("summary", { hasText: "Who Oversees Council District 4?" }) });
    await panel.locator("summary").click();
    await expect(panel).toContainText("Traci Park");
    await expect(panel).toContainText("caretaker");
    await expect(panel.locator("a")).toHaveCount(0); // links removed at the owner's request
  });
});

test.describe("neighborhood pages", () => {
  for (const slug of ["reseda", "encino", "hollywood-hollywood-hills", "los-feliz-silver-lake", "sherman-oaks-van-nuys", "studio-city-cahuenga-pass"]) {
    test(`${slug}: layout and content rules`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`/neighborhood/${slug}/`);
      const main = page.locator("main");
      await expect(main.getByRole("heading", { name: /^About / })).toHaveCount(0);
      await expect(main).not.toContainText(/Last reviewed|Content owner|Header photo/);
      // First content under the header is Local Resources.
      expect((await main.locator("h2").first().textContent())!.trim()).toBe("Local Resources");
      // Category blocks: Title Case headings, a photo above each, no icons in the headings, two per row.
      const blocks = main.locator(".places-block");
      const titles = await blocks.locator("h3").allTextContents();
      for (const t of titles) expect(["Neighborhood Councils & Community Groups", "Libraries, Markets & Post Offices", "Police & Fire Stations", "Parks & Recreation"]).toContain(t);
      await expect(blocks.locator("h3 svg")).toHaveCount(0);
      expect(await blocks.locator(".places-block__img img").count()).toBe(titles.length);
      const xs = await blocks.evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().left)));
      expect(new Set(xs).size).toBe(2);
      // MyLA311 box: logo, large heading, clear button, district office contact underneath.
      const box = main.locator(".report311");
      await expect(box.locator("img")).toHaveAttribute("src", /myla311-logo/);
      await expect(box).toHaveCSS("background-color", "rgb(227, 241, 249)");
      await expect(box.getByRole("heading", { name: "Report a problem in this area" })).toBeVisible();
      await expect(box.getByRole("link", { name: /Open MyLA311/ })).toHaveAttribute("href", "https://myla311.lacity.gov/");
      await expect(box.locator(".report311__or")).toHaveText("Or contact MyLA311 by dialing 311 or (213) 473-3231");
      await expect(box.locator('a[href="tel:+12134733231"]')).toHaveText("(213) 473-3231");
      await expect(box.locator("img")).toHaveCSS("width", "78px");
      await expect(box.getByRole("link", { name: /Open MyLA311/ })).toHaveAttribute("target", "_blank");
      const proj = main.locator(".projects-feature h2");
      if (await proj.count()) { await expect(proj).toHaveCSS("font-size", "36px"); await expect(proj.locator("svg")).toHaveCount(1);
        await expect(main.locator(".projects-feature")).toHaveCSS("border-top-width", "0px");
        const tile = main.locator(".dated__tile").first();
        await expect(tile.locator(".dated__month")).toHaveText(/^[A-Z][a-z]{2}$/);
        await expect(tile.locator(".dated__year")).toHaveText(/^20\d\d$/);
        expect(await main.locator(".dated__tile").count()).toBe(await main.locator(".dated__item").count()); }
      // Related topics: filled with the topic tint, no visible outline until hover.
      const card = main.locator(".card--filled").first();
      await expect(card.locator(".card__icon")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)"); // no white icon box on a filled card
      await expect(main.locator(".card--filled")).toHaveCount(3);
      expect(await card.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe("rgb(255, 255, 255)");
      await expect(card).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
      // Share: centered, two icon buttons, no "More".
      const share = main.locator(".share");
      await expect(share).toContainText("Share This Page");
      await expect(share.locator(".share__btn")).toHaveCount(2);
      const sb = (await share.boundingBox())!;
      expect(Math.abs(sb.x + sb.width / 2 - 640)).toBeLessThan(12);
    });
  }
  test("right column stays in view while scrolling and releases at Related topics", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/neighborhood/studio-city-cahuenga-pass/");
    const col = page.locator(".sticky-col");
    const top = async () => Math.round((await col.boundingBox())!.y);
    const start = await page.locator(".split--sticky").evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
    await page.evaluate((y) => window.scrollTo(0, y + 200), start);
    expect(await top()).toBe(16); // pinned 16px from the top
    await page.evaluate((y) => window.scrollTo(0, y + 500), start);
    expect(await top()).toBe(16);
    await page.locator("#topics").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 500));
    expect(await top()).toBeLessThan(0); // released and scrolled away
  });
});

test.describe("interior pages", () => {
  test("page headers are dark blue with white text", async ({ page }) => {
    for (const route of ["/city-services/", "/initiative/parks/", "/events/", "/need-help/", "/search/"]) {
      await page.goto(route);
      const h = page.locator(".page-header");
      await expect(h, route).toHaveCSS("background-color", "rgb(0, 122, 153)");
      await expect(h.locator("h1"), route).toHaveCSS("color", "rgb(255, 255, 255)");
    }
  });
  test("topics page starts with the button cluster; neighborhoods page is three columns of photo tiles", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/topics-resources/");
    await expect(page.locator("main .pills .pill")).toHaveCount(10);
    await page.goto("/neighborhoods/");
    const xs = await page.locator(".tile").evaluateAll((ts) => ts.map((t) => Math.round(t.getBoundingClientRect().left)));
    expect(xs).toHaveLength(6);
    expect(new Set(xs).size).toBe(3);
  });
  test("City Clerk section uses the Clerk purple; social icons invert on hover", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".clerk")).toHaveCSS("background-color", "rgb(69, 17, 73)");
    const icon = page.locator(".site-footer__social a").first();
    await icon.scrollIntoViewIfNeeded();
    await icon.hover();
    await expect(icon).toHaveCSS("color", "rgb(16, 54, 66)"); // navy footer: white icons invert to navy on white
    await expect(icon).toHaveCSS("background-color", "rgb(255, 255, 255)");
  });
});

test.describe("layout", () => {
  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    test(`no horizontal overflow or broken images at ${width}px`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 900 });
      for (const route of templates) {
        await page.goto(route);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${route} @ ${width}`).toBeLessThanOrEqual(0);
        const broken = await page.evaluate(async () => {
          const imgs = Array.from(document.images);
          imgs.forEach((i) => (i.loading = "eager"));
          await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
          return imgs.filter((i) => i.naturalWidth === 0).map((i) => i.src);
        });
        expect(broken, `${route} @ ${width}`).toEqual([]);
      }
    });
  }
  test("reflows at 400% zoom equivalent (320 CSS px wide, 256 high) without two-dimensional scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    for (const route of ["/", "/initiative/renters-rights/", "/events/", "/need-help/"]) {
      await page.goto(route);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(320);
    }
  });
  test("touch targets in the header are at least 24px (WCAG 2.2 AA) and primary controls 44px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/district-4/");
    const small = await page.evaluate(() => Array.from(document.querySelectorAll(".citybar a, .site-header a, .site-header button")).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 24 || r.height < 24); }).map((e) => e.textContent?.trim()));
    expect(small).toEqual([]);
    const menu = await page.getByRole("button", { name: "Menu" }).boundingBox();
    expect(menu!.height).toBeGreaterThanOrEqual(44);
  });
  test("reduced motion removes transitions", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const d = await page.locator(".btn").first().evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(d).toBeLessThan(0.001);
  });
});

test("internal links: every link on every required page resolves", async ({ page, request }) => {
  test.setTimeout(240_000);
  const seen = new Map<string, string>();
  for (const route of requiredRoutes) {
    await page.goto(route);
    for (const h of await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) if (!seen.has(h)) seen.set(h, route);
  }
  const bad: string[] = [];
  for (const [href, from] of seen) {
    const [path, hash] = href.split("#");
    const res = await request.get(path || "/");
    if (res.status() !== 200) { bad.push(`${href} (from ${from}) -> ${res.status()}`); continue; }
    if (hash && !(await res.text()).includes(`id="${hash}"`)) bad.push(`${href} (from ${from}) -> missing #${hash}`);
  }
  expect(bad).toEqual([]);
  expect(seen.size).toBeGreaterThan(30);
});
