import { NextResponse } from "next/server";
import { destroySession, getCurrentUser, recordAuditLog } from "@/modules/auth/session";

export async function POST() {
  const user = await getCurrentUser();
  if (user) {
    await recordAuditLog({
      actor: user,
      action: "auth.logout",
      entityType: "user",
      entityId: user.id,
    });
  }
  await destroySession();
  return NextResponse.json({ ok: true });
}
