export const PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard.view",
  CONTENT_CREATE: "content.create",
  CONTENT_EDIT: "content.edit",
  CONTENT_PUBLISH: "content.publish",
  MEDIA_MANAGE: "media.manage",
  INQUIRIES_MANAGE: "inquiries.manage",
  SEO_MANAGE: "seo.manage",
  SETTINGS_MANAGE: "settings.manage",
  USERS_MANAGE: "users.manage",
  AUDIT_VIEW: "audit.view",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type RoleSlug = "super_admin" | "editor" | "reviewer" | "sales";

export const ROLE_DEFINITIONS: Record<
  RoleSlug,
  { name: string; description: string; permissions: PermissionKey[] }
> = {
  super_admin: {
    name: "Super Admin",
    description: "Full administrative, content, sales, security, and user control.",
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.CONTENT_CREATE,
      PERMISSIONS.CONTENT_EDIT,
      PERMISSIONS.CONTENT_PUBLISH,
      PERMISSIONS.MEDIA_MANAGE,
      PERMISSIONS.INQUIRIES_MANAGE,
      PERMISSIONS.SEO_MANAGE,
      PERMISSIONS.SETTINGS_MANAGE,
      PERMISSIONS.USERS_MANAGE,
      PERMISSIONS.AUDIT_VIEW,
    ],
  },
  editor: {
    name: "Editor",
    description: "Create and edit draft content, manage media library and SEO metadata.",
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.CONTENT_CREATE,
      PERMISSIONS.CONTENT_EDIT,
      PERMISSIONS.MEDIA_MANAGE,
      PERMISSIONS.SEO_MANAGE,
    ],
  },
  reviewer: {
    name: "Reviewer",
    description: "Review, edit, and publish approved content revisions, media, and SEO.",
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.CONTENT_EDIT,
      PERMISSIONS.CONTENT_PUBLISH,
      PERMISSIONS.MEDIA_MANAGE,
      PERMISSIONS.SEO_MANAGE,
    ],
  },
  sales: {
    name: "Sales",
    description: "Access dashboard metrics and manage RFP inquiries and lead pipeline.",
    permissions: [PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.INQUIRIES_MANAGE],
  },
};

export const PERMISSION_CATALOG: { key: PermissionKey; label: string; groupName: string }[] = [
  { key: PERMISSIONS.DASHBOARD_VIEW, label: "View CMS Dashboard", groupName: "General" },
  { key: PERMISSIONS.CONTENT_CREATE, label: "Create Content Drafts", groupName: "Content" },
  { key: PERMISSIONS.CONTENT_EDIT, label: "Edit Content & Sections", groupName: "Content" },
  { key: PERMISSIONS.CONTENT_PUBLISH, label: "Publish Content & Restore Revisions", groupName: "Content" },
  { key: PERMISSIONS.MEDIA_MANAGE, label: "Manage Media Library & Documents", groupName: "Media" },
  { key: PERMISSIONS.INQUIRIES_MANAGE, label: "Manage RFP Inquiries & Pipeline", groupName: "Sales" },
  { key: PERMISSIONS.SEO_MANAGE, label: "Manage SEO Metadata & Redirects", groupName: "SEO" },
  { key: PERMISSIONS.SETTINGS_MANAGE, label: "Manage Site Settings & Navigation", groupName: "Administration" },
  { key: PERMISSIONS.USERS_MANAGE, label: "Manage CMS Users & Roles", groupName: "Administration" },
  { key: PERMISSIONS.AUDIT_VIEW, label: "View Audit Logs", groupName: "Administration" },
];

export function hasPermission(
  userPermissions: readonly string[],
  required: PermissionKey,
): boolean {
  return userPermissions.includes(required);
}
