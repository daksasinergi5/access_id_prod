import { describe, expect, it } from "vitest";
import {
  hasPermission,
  PERMISSIONS,
  ROLE_DEFINITIONS,
} from "@/modules/auth/permissions";
import { rfpSubmissionSchema } from "@/lib/validation";
import { sanitizeSvg, validateUpload } from "@/lib/storage";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  getPublishedClientsAndTestimonials,
  getPublishedProjects,
  getPublishedServices,
} from "@/modules/content/queries";

describe("RBAC Permission Matrix (PRD Section 8)", () => {
  it("grants Super Admin every permission", () => {
    const perms = ROLE_DEFINITIONS.super_admin.permissions;
    for (const key of Object.values(PERMISSIONS)) {
      expect(hasPermission(perms, key)).toBe(true);
    }
  });

  it("prevents Editor from publishing content or viewing RFP leads", () => {
    const perms = ROLE_DEFINITIONS.editor.permissions;
    expect(hasPermission(perms, PERMISSIONS.CONTENT_CREATE)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.CONTENT_EDIT)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.CONTENT_PUBLISH)).toBe(false);
    expect(hasPermission(perms, PERMISSIONS.INQUIRIES_MANAGE)).toBe(false);
    expect(hasPermission(perms, PERMISSIONS.USERS_MANAGE)).toBe(false);
  });

  it("allows Reviewer to publish content but not manage RFP or settings", () => {
    const perms = ROLE_DEFINITIONS.reviewer.permissions;
    expect(hasPermission(perms, PERMISSIONS.CONTENT_PUBLISH)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.INQUIRIES_MANAGE)).toBe(false);
    expect(hasPermission(perms, PERMISSIONS.SETTINGS_MANAGE)).toBe(false);
  });

  it("restricts Sales to Dashboard and Inquiries", () => {
    const perms = ROLE_DEFINITIONS.sales.permissions;
    expect(hasPermission(perms, PERMISSIONS.DASHBOARD_VIEW)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.INQUIRIES_MANAGE)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.CONTENT_EDIT)).toBe(false);
    expect(hasPermission(perms, PERMISSIONS.CONTENT_PUBLISH)).toBe(false);
  });
});

describe("RFP Validation & Anti-Spam", () => {
  it("accepts a complete valid RFP payload", () => {
    const res = rfpSubmissionSchema.safeParse({
      fullName: "Dewi Lestari",
      company: "PT Nusantara Energi",
      email: "dewi@nusantara-energi.co.id",
      whatsapp: "+62 812 3456 7890",
      serviceSlug: "mice",
      eventType: "Annual National Conference",
      estimatedDate: "Q4 2026",
      estimatedAttendees: "900",
      location: "Jakarta",
      budgetRange: "TBD",
      projectBrief: "Two-day national conference with plenary stage and QR delegate registration.",
      privacyConsent: true,
      sourceLocale: "en",
      websiteHoneypot: "",
    });
    expect(res.success).toBe(true);
  });

  it("rejects spam honeypot submissions and missing privacy consent", () => {
    const spam = rfpSubmissionSchema.safeParse({
      fullName: "Bot",
      company: "Spam Co",
      email: "bot@spam.example",
      whatsapp: "+62 812 0000 0000",
      eventType: "Event",
      projectBrief: "Spam payload longer than fifteen characters",
      privacyConsent: true,
      websiteHoneypot: "https://spam.example",
    });
    expect(spam.success).toBe(false);

    const noConsent = rfpSubmissionSchema.safeParse({
      fullName: "Andi",
      company: "PT Test",
      email: "andi@test.co.id",
      whatsapp: "+62 812 0000 0000",
      eventType: "Concert",
      projectBrief: "Valid event description exceeding 15 characters.",
      privacyConsent: false,
    });
    expect(noConsent.success).toBe(false);
  });
});

describe("Media Validation, SVG Sanitization & Rate Limiter", () => {
  it("strips scripts and inline event handlers from SVG logos", () => {
    const dirty =
      '<svg onload="alert(1)"><script>evil()</script><rect width="10" height="10"/></svg>';
    const clean = sanitizeSvg(dirty);
    expect(clean).not.toContain("<script>");
    expect(clean).not.toContain("onload=");
    expect(clean).toContain("<rect");
  });

  it("enforces MIME type and file size limits", () => {
    expect(
      validateUpload({ name: "stage.jpg", type: "image/jpeg", size: 5 * 1024 * 1024 }).ok,
    ).toBe(true);
    expect(
      validateUpload({ name: "huge.jpg", type: "image/jpeg", size: 25 * 1024 * 1024 }).ok,
    ).toBe(false);
    expect(
      validateUpload({ name: "script.exe", type: "application/x-msdownload", size: 1024 }).ok,
    ).toBe(false);
  });

  it("blocks requests exceeding rate limit window", () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(false);
  });
});

describe("CMS Publishing Workflow & Draft Isolation", () => {
  it("exposes all 7 published services in both Indonesian and English", async () => {
    const idServices = await getPublishedServices("id");
    const enServices = await getPublishedServices("en");
    expect(idServices.length).toBe(7);
    expect(enServices.length).toBe(7);
  });

  it("never leaks draft projects or unapproved testimonials onto the public website", async () => {
    const publicProjects = await getPublishedProjects("id");
    expect(publicProjects.some((p) => p.slug === "draft-verifikasi-harlah-100-tahun-nu")).toBe(
      false,
    );

    const publicClientsData = await getPublishedClientsAndTestimonials("id");
    expect(publicClientsData.testimonials.length).toBe(0);
    expect(
      publicClientsData.clients.some((c) => c.slug === "draft-client-verification-queue"),
    ).toBe(false);
  });
});
