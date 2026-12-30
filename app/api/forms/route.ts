import { NextResponse } from "next/server";
import { emailForms, emailSubject } from "@/content/email-forms";
import { site } from "@/content/site";

/**
 * Sends a website form to the district inbox through Resend (https://resend.com).
 *
 * Settings (Vercel → Project → Settings → Environment Variables; never in code):
 *   RESEND_API_KEY  required to send. Without it this route answers 503 and the form falls back to
 *                   opening the visitor's email app.
 *   FORMS_TO        overrides the recipient of every form. Leave it unset in production so each form
 *                   goes to its own inbox (content/email-forms.ts). On staging, set it to a test inbox
 *                   so trial entries never reach the office.
 *   FORMS_FROM      sender on a domain verified in Resend, e.g. "CD4 Website <forms@your-verified-domain>".
 *                   Resend's test sender (onboarding@resend.dev) can only deliver to the Resend account
 *                   owner's own address, so without FORMS_FROM the route sends only when FORMS_TO is set
 *                   (to that address); otherwise it answers 503 and the form uses the email-app fallback
 *                   instead of failing.
 *
 * Nothing is stored or logged: the answers go straight into the email. The visitor's address, when
 * given, is the Reply-To so staff can answer directly.
 */
export const dynamic = "force-dynamic";

const API = process.env.RESEND_API_URL || "https://api.resend.com/emails";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_FIELD = 2000;

// Best-effort limit per address per server instance: FORMS_RATE_LIMIT sends (default 5) per 10 minutes.
const LIMIT = Number(process.env.FORMS_RATE_LIMIT) || 5;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(req: Request) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return NextResponse.json({ ok: false, reason: "not-configured" }, { status: 503 });
  // No verified sending domain yet: Resend would refuse to deliver to the lacity.org inboxes.
  if (!process.env.FORMS_FROM && !process.env.FORMS_TO) return NextResponse.json({ ok: false, reason: "not-configured" }, { status: 503 });

  let input: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 20_000) return NextResponse.json({ ok: false, reason: "too-large" }, { status: 413 });
    input = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, reason: "bad-request" }, { status: 400 });
  }

  const form = emailForms[String(input.form) as keyof typeof emailForms];
  if (!form) return NextResponse.json({ ok: false, reason: "bad-request" }, { status: 400 });

  // Hidden field people never see; bots fill it in. Pretend success so they learn nothing.
  if (String(input.website ?? "").trim()) return NextResponse.json({ ok: true });

  const values = (input.values ?? {}) as Record<string, unknown>;
  const answers: { label: string; value: string }[] = [];
  for (const f of form.fields) {
    const v = String(values[f.name] ?? "").trim().slice(0, f.maxLength ?? MAX_FIELD);
    if (f.required && !v) return NextResponse.json({ ok: false, reason: "missing", field: f.name }, { status: 422 });
    if (f.type === "email" && v && !EMAIL_RE.test(v)) return NextResponse.json({ ok: false, reason: "invalid", field: f.name }, { status: 422 });
    if (f.options && v && !f.options.includes(v)) return NextResponse.json({ ok: false, reason: "invalid", field: f.name }, { status: 422 });
    answers.push({ label: f.label, value: v });
  }

  // Counted only for complete, valid messages about to be sent.
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ ok: false, reason: "rate-limited" }, { status: 429 });

  const from = String(input.page ?? "").slice(0, 200).replace(/[^\w\-/ .()]/g, "");
  const page = from || form.page;
  const replyTo = String(values.email ?? "").trim();
  const subject = emailSubject(form, page);
  const text = [`Form: ${form.title}`, `Sent from: ${site.url}${page.startsWith("/") ? page : ` (${page})`}`, "", ...answers.map((a) => `${a.label}: ${a.value || "—"}`)].join("\n");
  const html = `<p><strong>Form:</strong> ${escapeHtml(form.title)}<br><strong>Sent from:</strong> ${escapeHtml(site.url)}${escapeHtml(page.startsWith("/") ? page : ` (${page})`)}</p><table cellpadding="6" style="border-collapse:collapse">${answers
    .map((a) => `<tr><th align="left" valign="top" style="border-bottom:1px solid #ddd">${escapeHtml(a.label)}</th><td style="border-bottom:1px solid #ddd;white-space:pre-wrap">${escapeHtml(a.value || "—")}</td></tr>`)
    .join("")}</table>`;

  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.FORMS_FROM || "CD4 Website <onboarding@resend.dev>",
        to: [process.env.FORMS_TO || form.inbox],
        subject,
        text,
        html,
        ...(EMAIL_RE.test(replyTo) ? { reply_to: replyTo } : {}),
      }),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`forms: email service answered ${res.status}`); // status only, never the answers
      return NextResponse.json({ ok: false, reason: "send-failed" }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    console.error("forms: email service unreachable");
    return NextResponse.json({ ok: false, reason: "send-failed" }, { status: 502 });
  }
}
