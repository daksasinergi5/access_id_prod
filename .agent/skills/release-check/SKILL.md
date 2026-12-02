---
name: release-check
description: >-
  Use this skill before cutting a release, opening a production PR, or validating
  that the Access Indonesia website and CMS pass build, RBAC, and content integrity checks.
---

# Release Verification Runbook

Run these checks before merging or deploying changes to production.

## 1. Static & Automated Checks

```bash
grep -rn "—" src/ || echo "OK: no em dashes"
npm run typecheck
npm test
npm run lint
npm run build
```

## 2. Live Production Smoke Checks

Start the built app locally on a test port (`npx next start -p 3099`) and verify:

- Public bilingual pages (`/id`, `/en`, `/id/about`, `/id/services`, all 7 `/id/services/[slug]`, `/id/works`, `/id/clients`, `/id/gallery`, `/id/company-profile`, `/id/contact`, `/id/privacy-policy`) return HTTP `200`.
- `/sitemap.xml` and `/robots.txt` return HTTP `200` and `/robots.txt` disallows `/admin`.
- `/admin` redirects unauthenticated requests to `/admin/login`.
- Company Profile download (`/api/documents/<id>/download`) returns `Content-Type: application/pdf` with `%PDF-` header.
- Server-side RBAC returns HTTP `403` when an `Editor` requests `GET /api/inquiries`.
- `POST /api/inquiries` returns HTTP `201` with an `ACC-YYYY-XXXX` reference code and appears in `GET /api/inquiries?format=csv`.

## 3. Content Integrity Audit (PRD Section 28)

Confirm against `docs/DEPLOYMENT.md` that no unverified stats, placeholder phone numbers, unapproved testimonials, or dev placeholder images (`isDevPlaceholder: true`) are published to production.
