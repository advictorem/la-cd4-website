/**
 * Website forms that send by email (owner decision, Dec 2026).
 *
 * How they work: the form posts to /api/forms, which emails the answers to the district inbox through
 * Resend (subject names the form and page). Nothing is stored. If sending is not set up (no
 * RESEND_API_KEY) or fails, the form instead opens the visitor's own email app with the same message
 * already written, and says so; it only reports "sent" when the email service accepted the message.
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
  /** District inbox this form is sent to. */
  inbox: string;
  fields: EmailField[];
}

const formInbox = "contactCD4@lacity.org";
/** Sign-ups (page and pop-up) go to the caretaker office during the transition (client request, Dec 30, 2026). Set back to formInbox afterwards. */
const signupInbox = "cd4caretaker@lacity.org";

export const emailForms: Record<"assistance" | "signup", EmailFormConfig> = {
  assistance: {
    id: "assistance",
    title: "Request assistance",
    page: "/need-help/",
    submitLabel: "Send to the district office",
    inbox: formInbox,
    fields: [
      { name: "topic", label: "How can we assist you?", type: "select", required: true, error: "Choose what you need help with.",
        options: ["Help with a City Agency Service Request", "Request a Certificate", "Leave a General Comment"] },
      { name: "firstName", label: "First name", type: "text", required: true, autoComplete: "given-name", half: true },
      // Owner request (Dec 14, 2026): last name and phone are optional on every form.
      { name: "lastName", label: "Last name", type: "text", autoComplete: "family-name", half: true },
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", half: true },
      { name: "phone", label: "Phone", type: "tel", autoComplete: "tel", half: true },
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
    submitLabel: "Sign up",
    inbox: signupInbox,
    fields: [
      { name: "firstName", label: "First name", type: "text", required: true, autoComplete: "given-name", half: true },
      // Owner requests (Dec 14, 2026): first name and email are required on the sign-up form (page and pop-up).
      { name: "lastName", label: "Last name", type: "text", autoComplete: "family-name", half: true },
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", half: true },
      { name: "phone", label: "Phone", type: "tel", autoComplete: "tel", half: true },
    ],
  },
};

/** Subject line: names the form and the page it was sent from. */
export const emailSubject = (f: EmailFormConfig, pageOverride?: string) =>
  `CD4 website: ${f.title} form (${pageOverride ?? f.page})`;
