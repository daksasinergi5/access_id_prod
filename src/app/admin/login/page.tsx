import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/modules/auth/session";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "CMS Sign In | Access Indonesia",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/admin");
  }

  return (
    <div className="min-h-dvh bg-canvas flex flex-col items-center justify-center p-6">
      <LoginForm showDevHint={process.env.NODE_ENV !== "production"} />
      <p className="mt-6 text-xs text-muted">
        <Link href="/id" className="underline underline-offset-4 hover:text-ink">
          &larr; Return to Access Indonesia website
        </Link>
      </p>
    </div>
  );
}
