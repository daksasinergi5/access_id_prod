import { requireAuthPage } from "@/modules/auth/session";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Access Indonesia CMS",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuthPage();
  return <AdminShell user={user}>{children}</AdminShell>;
}
