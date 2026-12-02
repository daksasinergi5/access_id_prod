import { z } from "zod";

export const INQUIRY_STATUSES = [
  "new",
  "in_review",
  "contacted",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
  "archived",
] as const;

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export const rfpSubmissionSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter / Full name is required").max(120),
  company: z.string().trim().min(2, "Nama perusahaan atau instansi wajib diisi").max(160),
  email: z.string().trim().email("Masukkan alamat email resmi yang valid").max(160),
  whatsapp: z
    .string()
    .trim()
    .min(8, "Masukkan nomor WhatsApp yang valid")
    .max(30)
    .regex(/^[+0-9\s()-]{8,30}$/, "Format nomor WhatsApp tidak valid"),
  serviceSlug: z.string().trim().max(80).default(""),
  eventType: z.string().trim().min(2, "Pilih atau tuliskan jenis acara").max(120),
  estimatedDate: z.string().trim().max(80).default(""),
  estimatedAttendees: z.string().trim().max(80).default(""),
  location: z.string().trim().max(160).default(""),
  budgetRange: z.string().trim().max(120).default(""),
  projectBrief: z.string().trim().min(15, "Jelaskan ringkasan kebutuhan proyek minimal 15 karakter").max(5000),
  privacyConsent: z.literal(true, {
    error: "Persetujuan kebijakan privasi wajib dicentang",
  }),
  sourceLocale: z.enum(["id", "en"]).default("id"),
  websiteHoneypot: z.string().max(0, "Spam detected").optional().default(""),
});

export type RfpSubmissionInput = z.infer<typeof rfpSubmissionSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const inquiryUpdateSchema = z.object({
  status: z.enum(INQUIRY_STATUSES).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  note: z.string().trim().max(2000).optional(),
});

export const serviceUpdateSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  coverMediaId: z.string().uuid().nullable().optional(),
  draftContent: z.any().optional(),
  changeNote: z.string().trim().max(250).optional(),
  action: z.enum(["save_draft", "submit_review", "publish"]).default("save_draft"),
});

export const projectCreateSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  categoryId: z.string().uuid().nullable().optional(),
  clientId: z.string().uuid().nullable().optional(),
  clientDisplayName: z.string().trim().max(160).default(""),
  year: z.number().int().min(1999).max(2035),
  location: z.string().trim().max(160).default(""),
  coverMediaId: z.string().uuid().nullable().optional(),
  isFeatured: z.boolean().default(false),
  isVerified: z.boolean().default(false),
  verificationNote: z.string().trim().max(400).default(""),
  serviceIds: z.array(z.string().uuid()).default([]),
  draftContent: z.object({
    id: z.object({
      title: z.string().trim().min(2),
      subtitle: z.string().trim().default(""),
      overview: z.string().trim().default(""),
      challenge: z.string().trim().default(""),
      approach: z.string().trim().default(""),
      execution: z.string().trim().default(""),
      impact: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
      technicalSpecs: z.array(z.object({ label: z.string(), detail: z.string() })).default([]),
    }),
    en: z.object({
      title: z.string().trim().min(2),
      subtitle: z.string().trim().default(""),
      overview: z.string().trim().default(""),
      challenge: z.string().trim().default(""),
      approach: z.string().trim().default(""),
      execution: z.string().trim().default(""),
      impact: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
      technicalSpecs: z.array(z.object({ label: z.string(), detail: z.string() })).default([]),
    }),
    documentationMediaIds: z.array(z.string()).default([]),
  }),
});

export const pageSectionUpdateSchema = z.object({
  isVisible: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(99).optional(),
  layoutVariant: z.string().trim().max(40).optional(),
  draftData: z.record(z.string(), z.unknown()).optional(),
  action: z.enum(["save_draft", "publish"]).default("save_draft"),
  changeNote: z.string().trim().max(250).optional(),
});

export const userInviteSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(120),
  password: z.string().min(8, "Initial password must be at least 8 characters").max(128),
  roleSlug: z.enum(["super_admin", "editor", "reviewer", "sales"]),
});

export const seoUpdateSchema = z.object({
  routeKey: z.string().trim().min(1).max(120),
  titleId: z.string().trim().min(2).max(160),
  titleEn: z.string().trim().min(2).max(160),
  descriptionId: z.string().trim().max(320),
  descriptionEn: z.string().trim().max(320),
  ogImageUrl: z.string().trim().max(300).default(""),
  canonicalUrl: z.string().trim().max(300).default(""),
  noIndex: z.boolean().default(false),
});

export const redirectCreateSchema = z.object({
  fromPath: z.string().trim().startsWith("/").max(240),
  toPath: z.string().trim().startsWith("/").max(240),
  statusCode: z.union([z.literal(301), z.literal(302)]).default(301),
});

export function sanitizePlainText(input: string): string {
  return input.replace(/[<>]/g, "").trim();
}
