/**
 * Website forms that send by email (owner decision, Dec 2026).
 *
 * How they work: the visitor fills in the form on this site; pressing the button opens the visitor's own
 * email app with a message to the district inbox already written (recipient, subject naming the form and
 * page, and every answer in the body). Nothing is sent to or stored by this website, and nothing is sent
 * at all until the visitor presses Send in their email app.
 *
 * Fields mirror the Indigov forms they replace (checked Dec 14, 2026, without submitting anything).
 */
export type FieldType = "text" | "email" | "tel" | "select" | "radio" | "textarea";
export interface EmailField {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  autoComplete?: string;
  options?: string[];
  hint?: string;
  maxLength?: number;
  /** Message shown when a required field is left empty. */
  error?: string;
  /** Two short fields share a row on wide screens. */
  half?: boolean;
}
export interface EmailFormConfig {
  id: string;
  /** Names the form in the email subject. */
  title: string;
  /** Page the form lives on, also named in the subject and body. */
  page: string;
  submitLabel: string;
  fields: EmailField[];
}

export const formInbox = "contactCD4@lacity.org";

export const emailForms: Record<"assistance" | "signup", EmailFormConfig> = {
  assistance: {
    id: "assistance",
    title: "Request assistance",
    page: "/need-help/",
    submitLabel: "Write email to the district office",
    fields: [
      { name: "topic", label: "How can we assist you?", type: "select", required: true, error: "Choose what you need help with.",
        options: ["Help with a City Agency Service Request", "Request a Certificate", "Leave a General Comment"] },
      { name: "firstName", label: "First name", type: "text", required: true, autoComplete: "given-name", half: true },
      { name: "lastName", label: "Last name", type: "text", required: true, autoComplete: "family-name", half: true },
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", half: true },
      { name: "phone", label: "Phone", type: "tel", required: true, autoComplete: "tel", half: true },
      { name: "unhoused", label: "Currently unhoused?", type: "radio", required: true, options: ["No", "Yes"], error: "Choose No or Yes for “Currently unhoused?”" },
      { name: "address", label: "Street address of the issue or your home", type: "text", autoComplete: "street-address",
        hint: "Optional. Helps staff find the right City department." },
      { name: "srNumber", label: "MyLA311 service request number", type: "text", hint: "Optional. Include it if you already reported the issue to MyLA311.", half: true },
      { name: "message", label: "How can we help?", type: "textarea", required: true, maxLength: 1500, error: "Tell us how we can help.",
        hint: "Up to 1,500 characters. Please do not include Social Security, bank, or medical details." },
    ],
  },
  signup: {
    id: "signup",
    title: "Sign up for updates",
    page: "/sign-up/",
    submitLabel: "Sign up by email",
    fields: [
      { name: "firstName", label: "First name", type: "text", required: true, autoComplete: "given-name", half: true },
      { name: "lastName", label: "Last name", type: "text", required: true, autoComplete: "family-name", half: true },
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", half: true },
      { name: "phone", label: "Phone (optional)", type: "tel", autoComplete: "tel", half: true },
    ],
  },
};

/** Subject line: names the form and the page it was sent from. */
export const emailSubject = (f: EmailFormConfig, pageOverride?: string) =>
  `CD4 website: ${f.title} form (${pageOverride ?? f.page})`;
