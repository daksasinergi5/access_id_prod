"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { IconType } from "react-icons";
import {
  HiOutlineArrowRightOnRectangle,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineBars3,
  HiOutlineBriefcase,
  HiOutlineBuildingOffice2,
  HiOutlineCog6Tooth,
  HiOutlineDocumentArrowDown,
  HiOutlineDocumentText,
  HiOutlineFolderOpen,
  HiOutlineInboxStack,
  HiOutlinePhoto,
  HiOutlineRectangleStack,
  HiOutlineShieldCheck,
  HiOutlineSquares2X2,
  HiOutlineUsers,
  HiOutlineXMark,
} from "react-icons/hi2";
import {
  hasPermission,
  PERMISSIONS,
  type PermissionKey,
} from "@/modules/auth/permissions";
import type { AuthUser } from "@/modules/auth/session";

type NavItem = {
  href: string;
  label: string;
  Icon: IconType;
  permission?: PermissionKey;
};

type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      {
        href: "/admin",
        label: "Overview",
        Icon: HiOutlineSquares2X2,
        permission: PERMISSIONS.DASHBOARD_VIEW,
      },
    ],
  },
  {
    id: "content",
    label: "Content",
    items: [
      {
        href: "/admin/pages",
        label: "Pages",
        Icon: HiOutlineDocumentText,
        permission: PERMISSIONS.CONTENT_EDIT,
      },
      {
        href: "/admin/services",
        label: "Services",
        Icon: HiOutlineBriefcase,
        permission: PERMISSIONS.CONTENT_EDIT,
      },
      {
        href: "/admin/projects",
        label: "Projects",
        Icon: HiOutlineFolderOpen,
        permission: PERMISSIONS.CONTENT_EDIT,
      },
      {
        href: "/admin/clients",
        label: "Clients & Testimonials",
        Icon: HiOutlineBuildingOffice2,
        permission: PERMISSIONS.CONTENT_EDIT,
      },
    ],
  },
  {
    id: "assets",
    label: "Media & Assets",
    items: [
      {
        href: "/admin/media",
        label: "Media Library",
        Icon: HiOutlinePhoto,
        permission: PERMISSIONS.MEDIA_MANAGE,
      },
      {
        href: "/admin/gallery",
        label: "Gallery",
        Icon: HiOutlineRectangleStack,
        permission: PERMISSIONS.MEDIA_MANAGE,
      },
      {
        href: "/admin/documents",
        label: "Documents (PDF)",
        Icon: HiOutlineDocumentArrowDown,
        permission: PERMISSIONS.MEDIA_MANAGE,
      },
    ],
  },
  {
    id: "sales",
    label: "Sales & Leads",
    items: [
      {
        href: "/admin/inquiries",
        label: "Inquiries (RFP)",
        Icon: HiOutlineInboxStack,
        permission: PERMISSIONS.INQUIRIES_MANAGE,
      },
    ],
  },
  {
    id: "administration",
    label: "Administration",
    items: [
      {
        href: "/admin/users",
        label: "Users & Roles",
        Icon: HiOutlineUsers,
        permission: PERMISSIONS.USERS_MANAGE,
      },
      {
        href: "/admin/settings",
        label: "SEO & Settings",
        Icon: HiOutlineCog6Tooth,
        permission: PERMISSIONS.SEO_MANAGE,
      },
      {
        href: "/admin/audit",
        label: "Audit Logs",
        Icon: HiOutlineShieldCheck,
        permission: PERMISSIONS.AUDIT_VIEW,
      },
    ],
  },
];

export function AdminShell({
  user,
  children,
}: {
  user: AuthUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) =>
        !item.permission || hasPermission(user.permissions, item.permission),
    ),
  })).filter((group) => group.items.length > 0);

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-surface border-b border-border px-4 h-14 flex items-center justify-between">
        <Link
          href="/admin"
          aria-label="Access Indonesia CMS"
          className="inline-flex items-center gap-2"
        >
          <img
            src="/brand/logo-fc.png"
            alt="Access Indonesia"
            width={238}
            height={81}
            className="h-7 w-auto object-contain"
          />
          <span className="text-[11px] font-semibold uppercase tracking-wider px-1.5 py-0.5 bg-canvas border border-border rounded-[4px] text-brand-navy">
            CMS
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-sm font-semibold border border-border rounded-[var(--radius-admin)]"
        >
          {mobileOpen ? (
            <>
              <HiOutlineXMark aria-hidden="true" className="w-4 h-4" />
              <span>Close</span>
            </>
          ) : (
            <>
              <HiOutlineBars3 aria-hidden="true" className="w-4 h-4" />
              <span>Menu</span>
            </>
          )}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? "block" : "hidden"
        } lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh bg-surface border-b lg:border-b-0 lg:border-r border-border`}
      >
        <div className="hidden lg:flex items-center justify-between px-5 h-16 border-b border-border shrink-0">
          <Link
            href="/admin"
            aria-label="Access Indonesia CMS"
            className="inline-flex items-center"
          >
            <img
              src="/brand/logo-fc.png"
              alt="Access Indonesia"
              width={238}
              height={81}
              className="h-8 w-auto object-contain"
            />
          </Link>
          <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-canvas border border-border rounded-[4px] text-brand-navy">
            CMS
          </span>
        </div>

        <nav
          aria-label="CMS navigation"
          className="flex-1 px-3 py-4 overflow-y-auto space-y-5"
        >
          {visibleGroups.map((group, groupIdx) => (
            <div
              key={group.id}
              className={groupIdx > 0 ? "pt-4 border-t border-border/80" : ""}
            >
              <p
                id={`nav-group-${group.id}`}
                className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
              >
                {group.label}
              </p>
              <ul aria-labelledby={`nav-group-${group.id}`} className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.Icon;
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-2.5 min-h-[38px] px-3 text-sm rounded-[var(--radius-admin)] transition-colors ${
                          active
                            ? "bg-brand-navy text-white font-semibold"
                            : "text-ink font-medium hover:bg-canvas"
                        }`}
                      >
                        <Icon
                          aria-hidden="true"
                          className={`w-4 h-4 shrink-0 ${
                            active ? "text-white" : "text-muted"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-border space-y-3 shrink-0 bg-surface">
          <div className="text-xs">
            <p className="font-semibold text-ink truncate">{user.name}</p>
            <p className="text-muted truncate">
              {user.roleName} &middot; {user.email}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/id"
              target="_blank"
              className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 text-xs font-semibold border border-border text-ink hover:border-ink rounded-[var(--radius-admin)]"
            >
              <HiOutlineArrowTopRightOnSquare
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0"
              />
              <span>Public Site</span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 text-xs font-semibold border border-border text-muted hover:text-error hover:border-error rounded-[var(--radius-admin)]"
            >
              <HiOutlineArrowRightOnRectangle
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0"
              />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
