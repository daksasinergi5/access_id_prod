"use client";

import { useState } from "react";
import Link from "next/link";
import { localizedHref, type Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";

type ServiceOption = {
  slug: string;
  title: string;
};

type Props = {
  locale: Locale;
  messages: Messages;
  services: ServiceOption[];
  initialServiceSlug?: string;
  initialEventType?: string;
};

type FormValues = {
  fullName: string;
  company: string;
  email: string;
  whatsapp: string;
  serviceSlug: string;
  eventType: string;
  estimatedDate: string;
  estimatedAttendees: string;
  location: string;
  budgetRange: string;
  projectBrief: string;
  privacyConsent: boolean;
  websiteHoneypot: string;
};

export function RfpForm({
  locale,
  messages,
  services,
  initialServiceSlug = "",
  initialEventType = "",
}: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [values, setValues] = useState<FormValues>({
    fullName: "",
    company: "",
    email: "",
    whatsapp: "",
    serviceSlug: initialServiceSlug,
    eventType: initialEventType,
    estimatedDate: "",
    estimatedAttendees: "",
    location: "",
    budgetRange: "",
    projectBrief: "",
    privacyConsent: false,
    websiteHoneypot: "",
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const rfp = messages.rfp;

  const update = <K extends keyof FormValues>(key: K, val: FormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validateStep = (targetStep: 1 | 2 | 3): boolean => {
    const errors: Record<string, string> = {};

    if (targetStep === 1) {
      if (values.fullName.trim().length < 2) {
        errors.fullName =
          locale === "en" ? "Enter your full name." : "Masukkan nama lengkap Anda.";
      }
      if (values.company.trim().length < 2) {
        errors.company =
          locale === "en"
            ? "Enter your company or institution name."
            : "Masukkan nama perusahaan atau instansi resmi.";
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
        errors.email =
          locale === "en"
            ? "Enter a valid work email address (example: name@company.com)."
            : "Masukkan alamat email resmi yang valid (contoh: nama@perusahaan.co.id).";
      }
      if (!/^[+0-9\s()-]{8,30}$/.test(values.whatsapp.trim())) {
        errors.whatsapp =
          locale === "en"
            ? "Enter a valid WhatsApp number including country or area code."
            : "Masukkan nomor WhatsApp yang valid (minimal 8 digit).";
      }
    }

    if (targetStep === 2) {
      if (values.eventType.trim().length < 2) {
        errors.eventType =
          locale === "en"
            ? "Specify the event type you are planning."
            : "Tuliskan jenis acara yang sedang direncanakan.";
      }
    }

    if (targetStep === 3) {
      if (values.projectBrief.trim().length < 15) {
        errors.projectBrief =
          locale === "en"
            ? "Please provide at least 15 characters describing your production needs."
            : "Mohon jelaskan kebutuhan produksi minimal 15 karakter.";
      }
      if (!values.privacyConsent) {
        errors.privacyConsent =
          locale === "en"
            ? "Privacy policy agreement is required before submitting."
            : "Persetujuan kebijakan privasi wajib dicentang sebelum mengirim.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    if (!validateStep(1)) {
      setStep(1);
      return;
    }
    if (!validateStep(2)) {
      setStep(2);
      return;
    }
    if (!validateStep(3)) {
      setStep(3);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          sourceLocale: locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(
          data.error ||
            (locale === "en"
              ? "Unable to submit your request. Your form values have been preserved."
              : "Gagal mengirim permohonan. Data yang Anda isi tetap tersimpan di formulir."),
        );
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        return;
      }
      setSubmittedRef(data.referenceCode);
    } catch {
      setServerError(
        locale === "en"
          ? "Network error while sending request. Please try again; your entries are still intact."
          : "Kendala jaringan saat mengirim. Silakan coba lagi; data yang Anda isi tidak hilang.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-surface border border-border p-8 md:p-10 space-y-6 rounded-[var(--radius-public)]"
      >
        <p className="editorial-eyebrow text-success">
          {locale === "en" ? "SUBMISSION CONFIRMED" : "PERMOHONAN TERCATAT"}
        </p>
        <h2 className="editorial-h2 text-ink">{rfp.successTitle}</h2>
        <p className="text-base text-muted leading-relaxed">{rfp.successBody}</p>
        <div className="bg-canvas border border-border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[var(--radius-public)]">
          <span className="text-xs uppercase tracking-wider font-semibold text-muted">
            {rfp.referenceLabel}
          </span>
          <span className="font-display text-2xl font-bold text-ink tracking-tight">
            {submittedRef}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setSubmittedRef(null);
            setStep(1);
            setValues({
              fullName: "",
              company: "",
              email: "",
              whatsapp: "",
              serviceSlug: initialServiceSlug,
              eventType: "",
              estimatedDate: "",
              estimatedAttendees: "",
              location: "",
              budgetRange: "",
              projectBrief: "",
              privacyConsent: false,
              websiteHoneypot: "",
            });
          }}
          className="inline-flex items-center justify-center min-h-[46px] px-6 border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-canvas transition-colors rounded-[var(--radius-public)]"
        >
          {rfp.submitAnother}
        </button>
      </div>
    );
  }

  const steps = [
    { num: 1 as const, label: rfp.step1 },
    { num: 2 as const, label: rfp.step2 },
    { num: 3 as const, label: rfp.step3 },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-surface border border-border p-6 sm:p-8 md:p-10 space-y-8 rounded-[var(--radius-public)]"
    >
      {/* Progressive Disclosure Step Indicator */}
      <ol aria-label="Form progress" className="grid grid-cols-3 gap-2 border-b border-border pb-5">
        {steps.map((s) => {
          const isCurrent = step === s.num;
          const isDone = step > s.num;
          return (
            <li key={s.num}>
              <button
                type="button"
                onClick={() => {
                  if (s.num < step || validateStep(step)) setStep(s.num);
                }}
                aria-current={isCurrent ? "step" : undefined}
                className={`w-full text-left py-2 border-t-2 transition-colors ${
                  isCurrent
                    ? "border-brand text-ink"
                    : isDone
                      ? "border-ink text-ink"
                      : "border-border text-muted"
                }`}
              >
                <span className="block text-xs font-semibold tabular-nums">
                  0{s.num}
                </span>
                <span className="block text-sm font-semibold truncate">{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {serverError && (
        <div
          role="alert"
          className="p-4 border border-error bg-[#fef2f2] text-sm text-ink rounded-[var(--radius-public)]"
        >
          <strong className="text-error font-semibold">
            {locale === "en" ? "Error: " : "Kendala: "}
          </strong>
          {serverError}
        </div>
      )}

      {/* Anti-spam honeypot (hidden from humans) */}
      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor="rfp-website">Website</label>
        <input
          id="rfp-website"
          name="websiteHoneypot"
          tabIndex={-1}
          autoComplete="off"
          value={values.websiteHoneypot}
          onChange={(e) => update("websiteHoneypot", e.target.value)}
        />
      </div>

      {/* STEP 1: Contact Details */}
      {step === 1 && (
        <div className="space-y-5">
          <div>
            <label htmlFor="rfp-fullName" className="block text-sm font-semibold text-ink">
              {rfp.fullName} <span className="text-brand">*</span>
            </label>
            <p id="rfp-fullName-hint" className="text-xs text-muted mt-0.5 mb-1.5">
              {rfp.fullNameHint}
            </p>
            <input
              id="rfp-fullName"
              name="fullName"
              type="text"
              required
              autoComplete="name"
              value={values.fullName}
              onChange={(e) => update("fullName", e.target.value)}
              aria-invalid={fieldErrors.fullName ? "true" : "false"}
              aria-describedby={
                fieldErrors.fullName ? "rfp-fullName-hint rfp-fullName-err" : "rfp-fullName-hint"
              }
              className={`access-field w-full min-h-[46px] px-3.5 bg-canvas border text-ink text-base rounded-[var(--radius-public)] ${
                fieldErrors.fullName ? "user-invalid-fallback border-error" : "border-border"
              }`}
            />
            {fieldErrors.fullName && (
              <p id="rfp-fullName-err" role="alert" className="mt-1.5 text-xs text-error font-medium">
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="rfp-company" className="block text-sm font-semibold text-ink">
              {rfp.company} <span className="text-brand">*</span>
            </label>
            <p id="rfp-company-hint" className="text-xs text-muted mt-0.5 mb-1.5">
              {rfp.companyHint}
            </p>
            <input
              id="rfp-company"
              name="company"
              type="text"
              required
              autoComplete="organization"
              value={values.company}
              onChange={(e) => update("company", e.target.value)}
              aria-invalid={fieldErrors.company ? "true" : "false"}
              aria-describedby={
                fieldErrors.company ? "rfp-company-hint rfp-company-err" : "rfp-company-hint"
              }
              className={`access-field w-full min-h-[46px] px-3.5 bg-canvas border text-ink text-base rounded-[var(--radius-public)] ${
                fieldErrors.company ? "user-invalid-fallback border-error" : "border-border"
              }`}
            />
            {fieldErrors.company && (
              <p id="rfp-company-err" role="alert" className="mt-1.5 text-xs text-error font-medium">
                {fieldErrors.company}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="rfp-email" className="block text-sm font-semibold text-ink">
                {rfp.email} <span className="text-brand">*</span>
              </label>
              <p id="rfp-email-hint" className="text-xs text-muted mt-0.5 mb-1.5">
                {rfp.emailHint}
              </p>
              <input
                id="rfp-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={values.email}
                onChange={(e) => update("email", e.target.value)}
                aria-invalid={fieldErrors.email ? "true" : "false"}
                aria-describedby={
                  fieldErrors.email ? "rfp-email-hint rfp-email-err" : "rfp-email-hint"
                }
                className={`access-field w-full min-h-[46px] px-3.5 bg-canvas border text-ink text-base rounded-[var(--radius-public)] ${
                  fieldErrors.email ? "user-invalid-fallback border-error" : "border-border"
                }`}
              />
              {fieldErrors.email && (
                <p id="rfp-email-err" role="alert" className="mt-1.5 text-xs text-error font-medium">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="rfp-whatsapp" className="block text-sm font-semibold text-ink">
                {rfp.whatsapp} <span className="text-brand">*</span>
              </label>
              <p id="rfp-whatsapp-hint" className="text-xs text-muted mt-0.5 mb-1.5">
                {rfp.whatsappHint}
              </p>
              <input
                id="rfp-whatsapp"
                name="whatsapp"
                type="tel"
                required
                autoComplete="tel"
                value={values.whatsapp}
                onChange={(e) => update("whatsapp", e.target.value)}
                aria-invalid={fieldErrors.whatsapp ? "true" : "false"}
                aria-describedby={
                  fieldErrors.whatsapp ? "rfp-whatsapp-hint rfp-whatsapp-err" : "rfp-whatsapp-hint"
                }
                className={`access-field w-full min-h-[46px] px-3.5 bg-canvas border text-ink text-base rounded-[var(--radius-public)] ${
                  fieldErrors.whatsapp ? "user-invalid-fallback border-error" : "border-border"
                }`}
              />
              {fieldErrors.whatsapp && (
                <p id="rfp-whatsapp-err" role="alert" className="mt-1.5 text-xs text-error font-medium">
                  {fieldErrors.whatsapp}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Event Details */}
      {step === 2 && (
        <div className="space-y-5">
          <div>
            <label htmlFor="rfp-service" className="block text-sm font-semibold text-ink mb-1.5">
              {rfp.service}
            </label>
            <select
              id="rfp-service"
              name="serviceSlug"
              value={values.serviceSlug}
              onChange={(e) => update("serviceSlug", e.target.value)}
              className="w-full min-h-[46px] px-3.5 bg-canvas border border-border text-ink text-base rounded-[var(--radius-public)]"
            >
              <option value="">{rfp.selectService}</option>
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rfp-eventType" className="block text-sm font-semibold text-ink">
              {rfp.eventType} <span className="text-brand">*</span>
            </label>
            <p id="rfp-eventType-hint" className="text-xs text-muted mt-0.5 mb-1.5">
              {rfp.eventTypeHint}
            </p>
            <input
              id="rfp-eventType"
              name="eventType"
              type="text"
              required
              value={values.eventType}
              onChange={(e) => update("eventType", e.target.value)}
              aria-invalid={fieldErrors.eventType ? "true" : "false"}
              aria-describedby={
                fieldErrors.eventType ? "rfp-eventType-hint rfp-eventType-err" : "rfp-eventType-hint"
              }
              className={`access-field w-full min-h-[46px] px-3.5 bg-canvas border text-ink text-base rounded-[var(--radius-public)] ${
                fieldErrors.eventType ? "user-invalid-fallback border-error" : "border-border"
              }`}
            />
            {fieldErrors.eventType && (
              <p id="rfp-eventType-err" role="alert" className="mt-1.5 text-xs text-error font-medium">
                {fieldErrors.eventType}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="rfp-date" className="block text-sm font-semibold text-ink mb-1.5">
                {rfp.estimatedDate}
              </label>
              <input
                id="rfp-date"
                name="estimatedDate"
                type="text"
                placeholder="Q4 2026"
                value={values.estimatedDate}
                onChange={(e) => update("estimatedDate", e.target.value)}
                className="w-full min-h-[46px] px-3.5 bg-canvas border border-border text-ink text-base rounded-[var(--radius-public)]"
              />
            </div>

            <div>
              <label htmlFor="rfp-attendees" className="block text-sm font-semibold text-ink mb-1.5">
                {rfp.estimatedAttendees}
              </label>
              <input
                id="rfp-attendees"
                name="estimatedAttendees"
                type="text"
                placeholder="500 - 1.500"
                value={values.estimatedAttendees}
                onChange={(e) => update("estimatedAttendees", e.target.value)}
                className="w-full min-h-[46px] px-3.5 bg-canvas border border-border text-ink text-base rounded-[var(--radius-public)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="rfp-location" className="block text-sm font-semibold text-ink mb-1.5">
                {rfp.location}
              </label>
              <input
                id="rfp-location"
                name="location"
                type="text"
                placeholder="Jakarta / Surabaya"
                value={values.location}
                onChange={(e) => update("location", e.target.value)}
                className="w-full min-h-[46px] px-3.5 bg-canvas border border-border text-ink text-base rounded-[var(--radius-public)]"
              />
            </div>

            <div>
              <label htmlFor="rfp-budget" className="block text-sm font-semibold text-ink mb-1.5">
                {rfp.budgetRange}
              </label>
              <input
                id="rfp-budget"
                name="budgetRange"
                type="text"
                value={values.budgetRange}
                onChange={(e) => update("budgetRange", e.target.value)}
                className="w-full min-h-[46px] px-3.5 bg-canvas border border-border text-ink text-base rounded-[var(--radius-public)]"
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Project Brief & Privacy Consent */}
      {step === 3 && (
        <div className="space-y-5">
          <div>
            <label htmlFor="rfp-brief" className="block text-sm font-semibold text-ink">
              {rfp.projectBrief} <span className="text-brand">*</span>
            </label>
            <p id="rfp-brief-hint" className="text-xs text-muted mt-0.5 mb-1.5">
              {rfp.projectBriefHint}
            </p>
            <textarea
              id="rfp-brief"
              name="projectBrief"
              required
              rows={5}
              value={values.projectBrief}
              onChange={(e) => update("projectBrief", e.target.value)}
              aria-invalid={fieldErrors.projectBrief ? "true" : "false"}
              aria-describedby={
                fieldErrors.projectBrief ? "rfp-brief-hint rfp-brief-err" : "rfp-brief-hint"
              }
              className={`access-field w-full p-3.5 bg-canvas border text-ink text-base rounded-[var(--radius-public)] ${
                fieldErrors.projectBrief ? "user-invalid-fallback border-error" : "border-border"
              }`}
            />
            {fieldErrors.projectBrief && (
              <p id="rfp-brief-err" role="alert" className="mt-1.5 text-xs text-error font-medium">
                {fieldErrors.projectBrief}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="flex items-start gap-3 text-sm text-ink">
              <input
                type="checkbox"
                checked={values.privacyConsent}
                onChange={(e) => update("privacyConsent", e.target.checked)}
                className="mt-1 w-5 h-5 accent-brand shrink-0"
              />
              <span>
                {rfp.privacyConsent}{" "}
                <Link
                  href={localizedHref(locale, "/privacy-policy")}
                  className="underline underline-offset-2 text-brand font-semibold"
                >
                  {messages.nav.privacy}
                </Link>
              </span>
            </label>
            {fieldErrors.privacyConsent && (
              <p role="alert" className="text-xs text-error font-medium">
                {fieldErrors.privacyConsent}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-4 pt-4 border-t border-border">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
            className="inline-flex items-center justify-center min-h-[48px] px-6 border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-canvas transition-colors rounded-[var(--radius-public)]"
          >
            &larr; {rfp.back}
          </button>
        ) : (
          <span className="text-xs text-muted">
            {locale === "en" ? "Step 1 of 3" : "Langkah 1 dari 3"}
          </span>
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center justify-center min-h-[48px] px-7 bg-ink text-canvas text-sm font-semibold hover:bg-brand transition-colors rounded-[var(--radius-public)]"
          >
            {rfp.next} &rarr;
          </button>
        ) : (
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center min-h-[48px] px-7 bg-brand text-white text-sm font-semibold hover:bg-brand-hover disabled:opacity-60 transition-colors rounded-[var(--radius-public)]"
          >
            {submitting ? rfp.submitting : rfp.submit}
          </button>
        )}
      </div>
    </form>
  );
}
