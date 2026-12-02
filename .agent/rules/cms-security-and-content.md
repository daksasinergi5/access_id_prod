# CMS Security, RBAC & Content Integrity Rules

## Authorization & Auditability

- Enforce server-side permissions on every `/api/admin/*` endpoint and `/api/inquiries` GET/PATCH via `requireApiPermission(PERMISSIONS.*)` in `src/modules/auth/session.ts`.
- Never expose public signup for `/admin`; accounts are created only by `Super Admin` via `POST /api/admin/users`.
- Every CMS mutation (publish, draft save, user invite, inquiry update, media upload/delete, settings update) must call `recordAuditLog(...)`.
- Client RFP data (`inquiries`, `inquiry_activities`) is restricted strictly to `Super Admin` and `Sales` roles (`PERMISSIONS.INQUIRIES_MANAGE`).

## Draft vs Published Isolation

- Public read functions in `src/modules/content/queries.ts` must read ONLY `publishedData` / `publishedContent` where `status = 'published'`.
- Saving a draft in the CMS must never overwrite live `publishedData` or `publishedContent`.
- Publishing or unpublishing content must call `revalidatePath(...)` for both `/id` and `/en` routes and record a snapshot in `content_revisions`.

## Media & File Safety

- Validate file MIME type and size limits with `validateUpload(...)` in `src/lib/storage.ts`.
- Always sanitize SVG uploads with `sanitizeSvg(...)` to strip `<script>`, `<foreignObject>`, inline `on*` handlers, and `javascript:` URIs.
- Block deleting a `media_assets` record if it is still referenced by `services`, `projects`, `clients`, or `gallery_items`.

## Content Integrity (PRD Section 28)

- Do not invent clients, testimonials, awards, K3 certifications, office phone numbers, or event metrics.
- Testimonials appear publicly only when `status = 'published' AND isApproved = true AND isVerified = true`.
- Temporary development imagery must remain flagged `isDevPlaceholder: true` until replaced with authentic Access Indonesia photography.
