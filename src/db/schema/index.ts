import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

// ============================================================================
// 1. AUTHENTICATION, ROLES & RBAC
// ============================================================================

export const roles = pgTable("roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(), // super_admin | editor | reviewer | sales
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const permissions = pgTable("permissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique(), // e.g. dashboard.view, content.publish
  label: text("label").notNull(),
  groupName: text("group_name").notNull(),
});

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permissionId] })],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id),
    isActive: boolean("is_active").notNull().default(true),
    mfaEnabled: boolean("mfa_enabled").notNull().default(false),
    mfaSecret: text("mfa_secret"),
    invitedBy: uuid("invited_by"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("users_role_idx").on(table.roleId)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

// ============================================================================
// 2. MEDIA ASSETS
// ============================================================================

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    filename: text("filename").notNull(),
    originalName: text("original_name").notNull(),
    url: text("url").notNull(),
    mimeType: text("mime_type").notNull(),
    mediaType: text("media_type").notNull().default("image"), // image | logo | video | document
    fileSizeBytes: integer("file_size_bytes").notNull().default(0),
    width: integer("width"),
    height: integer("height"),
    folder: text("folder").notNull().default("general"),
    altId: text("alt_id").notNull().default(""),
    altEn: text("alt_en").notNull().default(""),
    captionId: text("caption_id").notNull().default(""),
    captionEn: text("caption_en").notNull().default(""),
    focalX: integer("focal_x").notNull().default(50),
    focalY: integer("focal_y").notNull().default(50),
    rightsInfo: text("rights_info").notNull().default(""),
    photographer: text("photographer").notNull().default(""),
    isDevPlaceholder: boolean("is_dev_placeholder").notNull().default(false),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("media_folder_idx").on(table.folder)],
);

// ============================================================================
// 3. PAGES & STRUCTURED PAGE SECTIONS (DRAFT + PUBLISHED SEPARATION)
// ============================================================================

export const pages = pgTable("pages", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(), // home | about | services | works | clients | gallery | company-profile | contact | privacy-policy
  titleId: text("title_id").notNull(),
  titleEn: text("title_en").notNull(),
  summaryId: text("summary_id").notNull().default(""),
  summaryEn: text("summary_en").notNull().default(""),
  status: text("status").notNull().default("published"), // draft | in_review | published
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pageSections = pgTable(
  "page_sections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pageId: uuid("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    sectionKey: text("section_key").notNull(),
    sectionType: text("section_type").notNull(), // hero | company_intro | services_showcase | selected_works | trusted_clients | company_profile | gallery_preview | contact_cta | timeline | pillars | offices | editorial_text
    layoutVariant: text("layout_variant").notNull().default("default"),
    sortOrder: integer("sort_order").notNull().default(0),
    isVisible: boolean("is_visible").notNull().default(true),
    draftData: jsonb("draft_data").$type<Record<string, unknown>>().notNull().default({}),
    publishedData: jsonb("published_data").$type<Record<string, unknown>>(),
    hasUnpublishedChanges: boolean("has_unpublished_changes").notNull().default(false),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("page_sections_page_key_idx").on(table.pageId, table.sectionKey),
    index("page_sections_order_idx").on(table.pageId, table.sortOrder),
  ],
);

// ============================================================================
// 4. SERVICES
// ============================================================================

export type LocalizedServiceContent = {
  title: string;
  eyebrow: string;
  tagline: string;
  intro: string;
  scopeOfWork: string[];
  capabilities: { title: string; detail: string }[];
  productionProcess: { phase: string; title: string; detail: string }[];
  faq: { question: string; answer: string }[];
};

export type ServiceContentBundle = {
  id: LocalizedServiceContent;
  en: LocalizedServiceContent;
  coverMediaId: string | null;
};

export const services = pgTable("services", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"), // draft | in_review | published
  coverMediaId: uuid("cover_media_id").references(() => mediaAssets.id, { onDelete: "set null" }),
  draftContent: jsonb("draft_content").$type<ServiceContentBundle>().notNull(),
  publishedContent: jsonb("published_content").$type<ServiceContentBundle>(),
  hasUnpublishedChanges: boolean("has_unpublished_changes").notNull().default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 5. CLIENTS, TESTIMONIALS & PROJECTS
// ============================================================================

export const clients = pgTable("clients", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  industryId: text("industry_id").notNull().default(""),
  industryEn: text("industry_en").notNull().default(""),
  logoMediaId: uuid("logo_media_id").references(() => mediaAssets.id, { onDelete: "set null" }),
  websiteUrl: text("website_url").notNull().default(""),
  isFeatured: boolean("is_featured").notNull().default(false),
  isVerified: boolean("is_verified").notNull().default(false),
  verificationNote: text("verification_note").notNull().default(""),
  status: text("status").notNull().default("draft"), // draft | published
  sortOrder: integer("sort_order").notNull().default(0),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const testimonials = pgTable("testimonials", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientId: uuid("client_id").references(() => clients.id, { onDelete: "set null" }),
  authorName: text("author_name").notNull(),
  authorRoleId: text("author_role_id").notNull().default(""),
  authorRoleEn: text("author_role_en").notNull().default(""),
  quoteId: text("quote_id").notNull(),
  quoteEn: text("quote_en").notNull(),
  isApproved: boolean("is_approved").notNull().default(false),
  isVerified: boolean("is_verified").notNull().default(false),
  verificationNote: text("verification_note").notNull().default(""),
  status: text("status").notNull().default("draft"), // draft | published
  sortOrder: integer("sort_order").notNull().default(0),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const projectCategories = pgTable("project_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  nameId: text("name_id").notNull(),
  nameEn: text("name_en").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export type LocalizedProjectContent = {
  title: string;
  subtitle: string;
  overview: string;
  challenge: string;
  approach: string;
  execution: string;
  impact: { label: string; value: string }[];
  technicalSpecs: { label: string; detail: string }[];
};

export type ProjectContentBundle = {
  id: LocalizedProjectContent;
  en: LocalizedProjectContent;
  documentationMediaIds: string[];
};

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    categoryId: uuid("category_id").references(() => projectCategories.id, {
      onDelete: "set null",
    }),
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "set null" }),
    clientDisplayName: text("client_display_name").notNull().default(""),
    year: integer("year").notNull(),
    location: text("location").notNull().default(""),
    coverMediaId: uuid("cover_media_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    isFeatured: boolean("is_featured").notNull().default(false),
    isVerified: boolean("is_verified").notNull().default(false),
    verificationNote: text("verification_note").notNull().default(""),
    status: text("status").notNull().default("draft"), // draft | in_review | published
    sortOrder: integer("sort_order").notNull().default(0),
    draftContent: jsonb("draft_content").$type<ProjectContentBundle>().notNull(),
    publishedContent: jsonb("published_content").$type<ProjectContentBundle>(),
    hasUnpublishedChanges: boolean("has_unpublished_changes").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("projects_status_idx").on(table.status)],
);

export const projectServices = pgTable(
  "project_services",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.serviceId] })],
);

// ============================================================================
// 6. GALLERY
// ============================================================================

export const galleryAlbums = pgTable("gallery_albums", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  nameId: text("name_id").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionId: text("description_id").notNull().default(""),
  descriptionEn: text("description_en").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const galleryItems = pgTable(
  "gallery_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    albumId: uuid("album_id")
      .notNull()
      .references(() => galleryAlbums.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    titleId: text("title_id").notNull(),
    titleEn: text("title_en").notNull(),
    captionId: text("caption_id").notNull().default(""),
    captionEn: text("caption_en").notNull().default(""),
    location: text("location").notNull().default(""),
    year: integer("year").notNull().default(2025),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status").notNull().default("published"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("gallery_items_album_idx").on(table.albumId)],
);

// ============================================================================
// 7. DOCUMENTS (COMPANY PROFILE PDF) & OFFICES
// ============================================================================

export const documents = pgTable("documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  titleId: text("title_id").notNull(),
  titleEn: text("title_en").notNull(),
  descriptionId: text("description_id").notNull().default(""),
  descriptionEn: text("description_en").notNull().default(""),
  version: text("version").notNull().default("1.0"),
  language: text("language").notNull().default("bilingual"), // id | en | bilingual
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  fileSizeBytes: integer("file_size_bytes").notNull().default(0),
  mimeType: text("mime_type").notNull().default("application/pdf"),
  pageCount: integer("page_count").notNull().default(1),
  isActive: boolean("is_active").notNull().default(false),
  downloadCount: integer("download_count").notNull().default(0),
  uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const offices = pgTable("offices", {
  id: uuid("id").defaultRandom().primaryKey(),
  city: text("city").notNull(),
  labelId: text("label_id").notNull(),
  labelEn: text("label_en").notNull(),
  address: text("address").notNull(),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  mapsUrl: text("maps_url").notNull().default(""),
  isPrimary: boolean("is_primary").notNull().default(false),
  isVerified: boolean("is_verified").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 8. INQUIRIES (RFP PIPELINE) & ACTIVITIES
// ============================================================================

export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: text("reference_code").notNull().unique(),
    fullName: text("full_name").notNull(),
    company: text("company").notNull(),
    email: text("email").notNull(),
    whatsapp: text("whatsapp").notNull(),
    serviceSlug: text("service_slug").notNull().default(""),
    eventType: text("event_type").notNull().default(""),
    estimatedDate: text("estimated_date").notNull().default(""),
    estimatedAttendees: text("estimated_attendees").notNull().default(""),
    location: text("location").notNull().default(""),
    budgetRange: text("budget_range").notNull().default(""),
    projectBrief: text("project_brief").notNull().default(""),
    privacyConsent: boolean("privacy_consent").notNull().default(false),
    status: text("status").notNull().default("new"), // new | in_review | contacted | proposal_sent | negotiation | won | lost | archived
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    sourceLocale: text("source_locale").notNull().default("id"),
    ipHash: text("ip_hash").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("inquiries_status_idx").on(table.status),
    index("inquiries_created_idx").on(table.createdAt),
  ],
);

export const inquiryActivities = pgTable(
  "inquiry_activities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inquiryId: uuid("inquiry_id")
      .notNull()
      .references(() => inquiries.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actionType: text("action_type").notNull(), // created | status_changed | assigned | note_added
    note: text("note").notNull().default(""),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("inquiry_activities_inquiry_idx").on(table.inquiryId)],
);

// ============================================================================
// 9. REVISIONS, SETTINGS, NAVIGATION, SEO, REDIRECTS & AUDIT LOGS
// ============================================================================

export const contentRevisions = pgTable(
  "content_revisions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entityType: text("entity_type").notNull(), // page_section | service | project
    entityId: uuid("entity_id").notNull(),
    versionNumber: integer("version_number").notNull(),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
    changeNote: text("change_note").notNull().default(""),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("revisions_entity_idx").on(table.entityType, table.entityId)],
);

export const siteSettings = pgTable("site_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull().default({}),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const navigationItems = pgTable("navigation_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  location: text("location").notNull().default("header"), // header | footer_company | footer_services
  labelId: text("label_id").notNull(),
  labelEn: text("label_en").notNull(),
  href: text("href").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const seoMetadata = pgTable("seo_metadata", {
  id: uuid("id").defaultRandom().primaryKey(),
  routeKey: text("route_key").notNull().unique(), // e.g. home, about, services, works, service:mice
  titleId: text("title_id").notNull(),
  titleEn: text("title_en").notNull(),
  descriptionId: text("description_id").notNull(),
  descriptionEn: text("description_en").notNull(),
  ogImageUrl: text("og_image_url").notNull().default(""),
  canonicalUrl: text("canonical_url").notNull().default(""),
  noIndex: boolean("no_index").notNull().default(false),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const redirects = pgTable("redirects", {
  id: uuid("id").defaultRandom().primaryKey(),
  fromPath: text("from_path").notNull().unique(),
  toPath: text("to_path").notNull(),
  statusCode: integer("status_code").notNull().default(301),
  isActive: boolean("is_active").notNull().default(true),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: text("actor_email").notNull().default("system"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull().default(""),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    ipAddress: text("ip_address").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("audit_logs_created_idx").on(table.createdAt)],
);
