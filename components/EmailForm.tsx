"use client";
import { useId, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { emailSubject, formInbox, type EmailFormConfig } from "@/content/email-forms";
import { site } from "@/content/site";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A form that sends by email from the visitor's own email app (see content/email-forms.ts).
 * - Nothing is posted to this website; the form has no action and makes no network request.
 * - On submit it checks the answers, then opens a mailto: link to the district inbox with the subject
 *   naming the form and page, and every answer in the body.
 * - It never says the message was sent: only the visitor's email app can send it. A fallback link and the
 *   inbox address are shown in case no email app opens.
 * Errors are listed in a summary that takes focus, and each field is marked and described.
 */
export function EmailForm({ form, compact, fromPopup }: { form: EmailFormConfig; compact?: boolean; fromPopup?: boolean }) {
  const uid = useId();
  const pathname = usePathname();
  const ref = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mailto, setMailto] = useState("");
  const [count, setCount] = useState(0);
  const fid = (name: string) => `${uid}-${name}`;
  const page = fromPopup ? `sign-up pop-up on ${pathname}` : form.page;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const found: Record<string, string> = {};
    for (const f of form.fields) {
      const v = String(data.get(f.name) ?? "").trim();
      if (f.required && !v) found[f.name] = f.error ?? `Enter your ${f.label.toLowerCase()}.`;
      else if (f.type === "email" && v && !EMAIL_RE.test(v)) found[f.name] = "Enter an email address like name@example.com.";
    }
    setErrors(found);
    if (Object.keys(found).length) {
      setMailto("");
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    const lines = form.fields.map((f) => {
      const v = String(data.get(f.name) ?? "").trim();
      return f.type === "textarea" ? `${f.label}:\n${v || "—"}` : `${f.label}: ${v || "—"}`;
    });
    const body = [`Form: ${form.title}`, `Sent from: ${site.url}${fromPopup ? pathname : form.page}${fromPopup ? " (sign-up pop-up)" : ""}`, "", ...lines].join("\n");
    const url = `mailto:${formInbox}?subject=${encodeURIComponent(emailSubject(form, page))}&body=${encodeURIComponent(body)}`;
    setMailto(url);
    window.location.href = url;
  }

  const errorList = form.fields.filter((f) => errors[f.name]);
  return (
    <form ref={ref} className={`mailform${compact ? " mailform--compact" : ""}`} noValidate onSubmit={onSubmit} aria-label={`${form.title} form`}>
      {errorList.length > 0 && (
        <div className="mailform__errors" role="alert" tabIndex={-1} ref={summaryRef}>
          <h3>Please fix {errorList.length === 1 ? "this" : `these ${errorList.length}`} before continuing</h3>
          <ul>{errorList.map((f) => <li key={f.name}><a href={`#${fid(f.name)}`} onClick={(ev) => { ev.preventDefault(); document.getElementById(fid(f.name))?.focus(); }}>{errors[f.name]}</a></li>)}</ul>
        </div>
      )}
      <p className="mailform__req">Fields marked <span aria-hidden="true">*</span><span className="visually-hidden">required</span> are required.</p>
      <div className="mailform__grid">
        {form.fields.map((f) => {
          const id = fid(f.name);
          const err = errors[f.name];
          const described = [f.hint ? `${id}-hint` : "", err ? `${id}-err` : "", f.maxLength ? `${id}-count` : ""].filter(Boolean).join(" ") || undefined;
          const common = { id, name: f.name, required: f.required, "aria-invalid": err ? true : undefined, "aria-describedby": described } as const;
          const label = <>{f.label}{f.required && <span className="mailform__star" aria-hidden="true"> *</span>}</>;
          if (f.type === "radio") return (
            <fieldset key={f.name} className="mailform__field mailform__field--full" aria-describedby={described} aria-invalid={err ? true : undefined}>
              <legend>{label}</legend>
              {err && <p className="mailform__err" id={`${id}-err`}>{err}</p>}
              <div className="mailform__radios">
                {f.options!.map((o, i) => (
                  <label key={o}><input type="radio" name={f.name} value={o} id={i === 0 ? id : undefined} required={f.required} /> {o}</label>
                ))}
              </div>
            </fieldset>
          );
          return (
            <div key={f.name} className={`mailform__field${f.half ? "" : " mailform__field--full"}`}>
              <label htmlFor={id}>{label}</label>
              {f.hint && <p className="mailform__hint" id={`${id}-hint`}>{f.hint}</p>}
              {err && <p className="mailform__err" id={`${id}-err`}>{err}</p>}
              {f.type === "select" ? (
                <select {...common} defaultValue="">
                  <option value="" disabled>Choose one</option>
                  {f.options!.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : f.type === "textarea" ? (
                <>
                  <textarea {...common} rows={6} maxLength={f.maxLength} onChange={(e) => setCount(e.target.value.length)} />
                  {f.maxLength && <p className="mailform__count" id={`${id}-count`}>{count.toLocaleString()} of {f.maxLength.toLocaleString()} characters</p>}
                </>
              ) : (
                <input {...common} type={f.type} autoComplete={f.autoComplete} inputMode={f.type === "tel" ? "tel" : undefined} />
              )}
            </div>
          );
        })}
      </div>
      <div className="mailform__actions">
        <button type="submit" className="btn mailform__submit">{form.submitLabel}</button>
        <p className="mailform__note">This opens your email app with your message to {formInbox} ready to send. Nothing is sent until you press Send there.</p>
      </div>
      <div className="mailform__status" role="status" aria-live="polite">
        {mailto && (
          <p>Your email app should now be open with your message ready. <strong>Press Send in your email app to send it.</strong> If nothing opened, <a href={mailto}>open the email again</a> or write to <a href={`mailto:${formInbox}`}>{formInbox}</a>.</p>
        )}
      </div>
    </form>
  );
}
