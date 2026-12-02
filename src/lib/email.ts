export type InquiryNotificationPayload = {
  referenceCode: string;
  fullName: string;
  company: string;
  email: string;
  whatsapp: string;
  serviceSlug: string;
  eventType: string;
  projectBrief: string;
};

export async function sendInquiryNotification(
  payload: InquiryNotificationPayload,
): Promise<{ delivered: boolean; channel: "resend" | "log" }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.NOTIFICATION_EMAIL_FROM ||
    "Access Indonesia <no-reply@access-indonesia.example>";
  const to =
    process.env.NOTIFICATION_EMAIL_TO || "sales@access-indonesia.example";

  if (apiKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          reply_to: payload.email,
          subject: `[RFP ${payload.referenceCode}] ${payload.company} - ${payload.eventType}`,
          text: [
            `New RFP Inquiry Recorded: ${payload.referenceCode}`,
            `Contact: ${payload.fullName} (${payload.company})`,
            `Email: ${payload.email}`,
            `WhatsApp: ${payload.whatsapp}`,
            `Service: ${payload.serviceSlug || "General"}`,
            `Event Type: ${payload.eventType}`,
            "",
            "Project Brief:",
            payload.projectBrief,
          ].join("\n"),
        }),
      });
      if (response.ok) {
        return { delivered: true, channel: "resend" };
      }
    } catch (error) {
      console.error("[email] Resend delivery failed, falling back to log:", error);
    }
  }

  console.info(
    "[email:dev-log] RFP notification queued:",
    JSON.stringify({
      to,
      referenceCode: payload.referenceCode,
      company: payload.company,
      eventType: payload.eventType,
    }),
  );
  return { delivered: false, channel: "log" };
}
