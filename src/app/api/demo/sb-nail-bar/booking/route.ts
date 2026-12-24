import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Booking email notification for the SB Nail Bar demo.
// Sends via Resend when RESEND_API_KEY + EMAIL_FROM are configured on the
// Prime Mind app. Without them the booking still succeeds and the response
// honestly reports emailSent: false so the UI never fakes a sent email.

type BookingPayload = {
  number?: string;
  service?: string;
  price?: number;
  date?: string;
  time?: string;
  name?: string;
  phone?: string;
  email?: string;
  notes?: string;
};

const SALON_EMAIL = process.env.SB_NAIL_BAR_BOOKING_EMAIL || "ivymai705@gmail.com";

async function sendResend(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { sent: false, reason: "not_configured" as const };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    if (!res.ok) return { sent: false, reason: `provider_${res.status}` as const };
    return { sent: true, reason: "ok" as const };
  } catch {
    return { sent: false, reason: "provider_error" as const };
  }
}

export async function POST(request: Request) {
  let body: BookingPayload;
  try {
    body = (await request.json()) as BookingPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const { number, service, price, date, time, name, phone, email, notes } = body;
  if (!service || !date || !time || !name || !phone) {
    return NextResponse.json({ ok: false, error: "missing_fields" }, { status: 400 });
  }

  const lines = [
    `New appointment booked on the SB Nail Bar website`,
    ``,
    `Confirmation: ${number || "-"}`,
    `Service: ${service}${price ? ` ($${price})` : ""}`,
    `Date: ${date}`,
    `Time: ${time}`,
    `Customer: ${name}`,
    `Phone: ${phone}`,
    email ? `Email: ${email}` : null,
    notes ? `Notes: ${notes}` : null,
    ``,
    `Pay at salon. Please call/text the customer if you need to change this time.`,
    `— SB Nail Bar online booking (built by Prime Mind Intelligence)`,
  ].filter(Boolean) as string[];
  const text = lines.join("\n");

  const salon = await sendResend(
    SALON_EMAIL,
    `💅 New booking ${number || ""}: ${service} — ${date} at ${time}`,
    text,
  );

  let customer = { sent: false, reason: "no_customer_email" as string };
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    customer = await sendResend(
      email,
      `You're booked at SB Nail Bar — ${date} at ${time}`,
      [
        `Hi ${name.split(" ")[0]},`,
        ``,
        `Your appointment is confirmed:`,
        `${service}${price ? ` ($${price})` : ""} on ${date} at ${time}`,
        `Confirmation: ${number || "-"}`,
        `SB Nail Bar, 632 State St, Santa Barbara · (805) 560-0020`,
        ``,
        `Pay at the salon. Need to change? Call or text us.`,
        `See you soon! 💅`,
      ].join("\n"),
    );
  }

  return NextResponse.json({
    ok: true,
    emailSent: salon.sent,
    emailReason: salon.reason,
    customerEmailSent: customer.sent,
    salonEmail: SALON_EMAIL,
  });
}
