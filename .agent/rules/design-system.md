# Access Indonesia Design System & UI Rules

Apply these standards to all public website (`src/app/[locale]/`, `src/components/public/`) and CMS (`src/app/admin/`, `src/components/admin/`) UI work.

## Official Brand Identity

- **Official Palette** (from `docs/Logo Guidelines Access Indonesia.png`):
  - `--brand-navy: #003a74` / hover `#002852` (official primary navy; WCAG AAA 11.31:1 with white)
  - `--brand-red-official: #ec1c24` (official brand red for logos, structural accents, non-text markers)
  - `--brand-primary: #c41219` / hover `#9f0e14` (WCAG AA-calibrated red for white-text CTA buttons & text links: 6.09:1 on white, 5.53:1 on canvas)
  - `--canvas: #f5f4f0`, `--surface: #ffffff`, `--ink: #151515`, `--muted: #626262`, `--border: #dddbd5`
- **Official Logos**:
  - Light surfaces: `/brand/logo-fc.png` (`238x81`)
  - Dark surfaces: `/brand/logo-wh.png` (`239x81`)
  - Always preserve native aspect ratio (`w-auto object-contain`); never stretch or recolor logos.

## Typography & Geometry

- Self-hosted variable fonts: `Space Grotesk Variable` (`font-display`) and `Inter Variable` (`font-sans`). Never switch back to `next/font/google` (breaks offline builds).
- Public website uses sharp editorial geometry (`--radius-public: 2px`), 60/30/10 color balance, and varied section compositions.
- CMS workspace uses operational geometry (`--radius-admin: 8px`) and grouped role-filtered navigation in `src/components/admin/AdminShell.tsx`.

## Icons, Motion & Accessibility

- Use `react-icons/hi2` (Heroicons 2 Outline) for functional UI icons; always pass `aria-hidden="true"` when paired with visible text.
- Public smooth scroll uses Lenis via `src/components/motion/SmoothScrollProvider.tsx` (`html` must keep `height: auto`, never `h-full`). Keep CMS `/admin` on native scroll.
- Respect `prefers-reduced-motion: reduce`, maintain >= 44x44px touch targets, visible `:focus-visible` outlines, WCAG AA contrast (`>= 4.5:1` normal text, `>= 3:1` large text/UI), and native `<dialog closedby="any">` with Safari fallback for modals.
- Never use em dashes (`—`), decorative emojis, generic purple/cyan gradients, or fabricated metrics/testimonials.
