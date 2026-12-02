import crypto from "crypto";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { inquiries, inquiryActivities, users } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { rfpSubmissionSchema, sanitizePlainText } from "@/lib/validation";
import { checkRateLimit, hashIp } from "@/lib/rate-limit";
import { sendInquiryNotification } from "@/lib/email";

function generateReferenceCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `ACC-${year}-${suffix}`;
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export async function POST(request: Request) {
  try {
    await ensureInitialized();

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";
    const ipHash = hashIp(ip);

    const rl = checkRateLimit({
      key: `rfp:${ipHash}`,
      limit: 6,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error:
            "Terlalu banyak pengiriman dalam waktu singkat. Mohon tunggu beberapa menit sebelum mencoba lagi.",
        },
        { status: 429 },
      );
    }

    const body = await request.json();
    const parsed = rfpSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return NextResponse.json(
        { error: "Periksa kembali kolom yang bertanda merah.", fieldErrors },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const referenceCode = generateReferenceCode();

    const [created] = await db
      .insert(inquiries)
      .values({
        referenceCode,
        fullName: sanitizePlainText(data.fullName),
        company: sanitizePlainText(data.company),
        email: data.email.toLowerCase(),
        whatsapp: sanitizePlainText(data.whatsapp),
        serviceSlug: sanitizePlainText(data.serviceSlug),
        eventType: sanitizePlainText(data.eventType),
        estimatedDate: sanitizePlainText(data.estimatedDate),
        estimatedAttendees: sanitizePlainText(data.estimatedAttendees),
        location: sanitizePlainText(data.location),
        budgetRange: sanitizePlainText(data.budgetRange),
        projectBrief: sanitizePlainText(data.projectBrief),
        privacyConsent: true,
        status: "new",
        sourceLocale: data.sourceLocale,
        ipHash,
      })
      .returning();

    await db.insert(inquiryActivities).values({
      inquiryId: created.id,
      actionType: "created",
      note: `RFP submitted via public website (${data.sourceLocale.toUpperCase()}).`,
      toStatus: "new",
    });

    await sendInquiryNotification({
      referenceCode: created.referenceCode,
      fullName: created.fullName,
      company: created.company,
      email: created.email,
      whatsapp: created.whatsapp,
      serviceSlug: created.serviceSlug,
      eventType: created.eventType,
      projectBrief: created.projectBrief,
    });

    return NextResponse.json(
      { id: created.id, referenceCode: created.referenceCode },
      { status: 201 },
    );
  } catch (err) {
    console.error("[api/inquiries POST]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat mencatat permohonan. Silakan coba lagi." },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.INQUIRIES_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status") || "";
  const query = (searchParams.get("q") || "").trim().toLowerCase();
  const format = searchParams.get("format") || "json";

  const rows = await db
    .select({
      id: inquiries.id,
      referenceCode: inquiries.referenceCode,
      fullName: inquiries.fullName,
      company: inquiries.company,
      email: inquiries.email,
      whatsapp: inquiries.whatsapp,
      serviceSlug: inquiries.serviceSlug,
      eventType: inquiries.eventType,
      estimatedDate: inquiries.estimatedDate,
      estimatedAttendees: inquiries.estimatedAttendees,
      location: inquiries.location,
      budgetRange: inquiries.budgetRange,
      projectBrief: inquiries.projectBrief,
      status: inquiries.status,
      assignedTo: inquiries.assignedTo,
      assignedName: users.name,
      sourceLocale: inquiries.sourceLocale,
      createdAt: inquiries.createdAt,
      updatedAt: inquiries.updatedAt,
    })
    .from(inquiries)
    .leftJoin(users, eq(inquiries.assignedTo, users.id))
    .orderBy(desc(inquiries.createdAt));

  const filtered = rows
    .filter((r) => !statusFilter || r.status === statusFilter)
    .filter(
      (r) =>
        !query ||
        r.company.toLowerCase().includes(query) ||
        r.fullName.toLowerCase().includes(query) ||
        r.referenceCode.toLowerCase().includes(query) ||
        r.serviceSlug.toLowerCase().includes(query) ||
        r.eventType.toLowerCase().includes(query),
    );

  if (format === "csv") {
    const header = [
      "Reference",
      "Company",
      "Contact Name",
      "Email",
      "WhatsApp",
      "Service",
      "Event Type",
      "Status",
      "Assigned To",
      "Created At",
    ].join(",");
    const lines = filtered.map((r) =>
      [
        r.referenceCode,
        r.company,
        r.fullName,
        r.email,
        r.whatsapp,
        r.serviceSlug,
        r.eventType,
        r.status,
        r.assignedName || "",
        new Date(r.createdAt).toISOString(),
      ]
        .map(escapeCsvCell)
        .join(","),
    );
    return new NextResponse([header, ...lines].join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="access-indonesia-inquiries.csv"',
      },
    });
  }

  return NextResponse.json({ inquiries: filtered });
}
