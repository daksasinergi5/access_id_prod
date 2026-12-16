# Access Indonesia Digital Platform: Deployment & Operations Guide

## 1. Architecture Overview

This repository is a modular monolith built with **Next.js 16 (App Router)**, **React 19**, **TypeScript Strict Mode**, **Tailwind CSS v4**, and **PostgreSQL via Drizzle ORM**.

- **Public Website (`/[locale]/*`)**: Bilingual Indonesian (`/id`) and English (`/en`) corporate editorial experience powered strictly by published CMS records.
- **Custom CMS (`/admin/*`)**: Role-based internal control room (`Super Admin`, `Editor`, `Reviewer`, `Sales`) with draft/published separation, revision history & restore, media library, PDF versioning, RFP pipeline CRM, SEO metadata, and audit logs.
- **Database Engine**:
  - Production / Docker: PostgreSQL 16 via `DATABASE_URL` (`docker-compose.yml` included).
  - Local Zero-Config Fallback: Embedded PGlite PostgreSQL persisted in `.data/pglite` when `DATABASE_URL` is unset.

## 2. Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Start PostgreSQL 16 via Docker Compose
docker compose up -d
cp .env.example .env
# Set DATABASE_URL=postgresql://access_id:access_id_dev_password@localhost:5432/access_indonesia

# 3. Bootstrap schema & seed draft CMS content + Company Profile PDF
npm run db:seed

# 4. Run development server
npm run dev
```

### Seeded Development Accounts (`/admin/login`)

| Role | Email | Initial Password |
| --- | --- | --- |
| Super Admin | `admin@access-indonesia.local` | `AdminAccess2026!` |
| Editor | `editor@access-indonesia.local` | `EditorAccess2026!` |
| Reviewer | `reviewer@access-indonesia.local` | `ReviewerAccess2026!` |
| Sales | `sales@access-indonesia.local` | `SalesAccess2026!` |

Rotate or deactivate all seeded accounts immediately before production deployment.

## 3. PostgreSQL Backup & Restore Procedure

```bash
# Create compressed logical backup
pg_dump "$DATABASE_URL" --format=custom --file="backup-$(date +%Y%m%d-%H%M).dump"

# Verify restore onto staging database
pg_restore --clean --if-exists --dbname="$STAGING_DATABASE_URL" backup-YYYYMMDD-HHMM.dump
```

## 4. Pre-Production Content Integrity Checklist (PRD Section 28)

Before launching to production, sign in as Super Admin or Reviewer and verify:

1. Replace placeholder Surabaya & Jakarta addresses, phone numbers, and WhatsApp numbers in `/admin/settings`.
2. Replace development placeholder photography (`/media/dev/*`) in `/admin/media`, Services, Projects, and Gallery with authentic Access Indonesia event documentation.
3. Verify any draft case studies (including historical dates and attendance figures) before changing status from `draft` to `published`.
4. Upload official client logos and approved written testimonials in `/admin/clients`.
5. Upload the final approved corporate PDF in `/admin/documents` and set it as active.
6. Configure demo `AUTH_SECRET` and `DATABASE_URL` in `.env` (full local: uploads live in `public/uploads`, no S3/R2 needed). Optionally set `NEXT_PUBLIC_SITE_URL` to the demo domain.
