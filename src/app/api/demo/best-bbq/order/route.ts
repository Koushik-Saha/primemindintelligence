import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Order / catering notification for the Best BBQ demo.
// IMPORTANT ROUTING: demo notifications go to Koushik (the builder) by
// default until the restaurant owner accepts the demo — never to the
// restaurant, so a test order can never read as a real order.
// Flip BEST_BBQ_DEMO_ORDER_EMAIL to the restaurant only after acceptance.
// Sends via Resend when RESEND_API_KEY + EMAIL_FROM are configured;
// otherwise honestly reports emailSent: false so the UI never fakes it.

type Payload = {
  kind?: "order" | "catering";
  number?: string;
  name?: string;
  phone?: string;
  email?: string;
  pickup?: string;
  date?: string;
  time?: string;
  guests?: string;
  notes?: string;
  lines?: { name: string; qty: number; price: number }[];
  subtotal?: number;
  tax?: number;
  total?: number;
  payment?: string;
};

const ROUTED_EMAIL =
  process.env.BEST_BBQ_DEMO_ORDER_EMAIL || "koushik@koushiksaha.dev";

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
  let body: Payload;
  try {
    body = (await request.json()) as Payload;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const kind = body.kind === "catering" ? "catering" : "order";
  const { number, name, phone, email, pickup, date, time, guests, notes, lines, subtotal, tax, total, payment } = body;
  if (!name || !phone) {
    return NextResponse.json({ ok: false, error: "missing_fields" }, { status: 400 });
  }
  if (kind === "order" && (!lines || lines.length === 0)) {
    return NextResponse.json({ ok: false, error: "empty_order" }, { status: 400 });
  }
  if (kind === "catering" && !date) {
    return NextResponse.json({ ok: false, error: "missing_date" }, { status: 400 });
  }

  const money = (n?: number) => `$${(n ?? 0).toFixed(2)}`;
  const text = [
    kind === "catering"
      ? `[DEMO ROUTING] New catering inquiry from the Best BBQ demo website`
      : `[DEMO ROUTING] New pickup order from the Best BBQ demo website`,
    ``,
    `Confirmation: ${number || "-"}`,
    `Customer: ${name}`,
    `Phone: ${phone}`,
    email ? `Email: ${email}` : null,
    kind === "catering" ? `Event date: ${date}${time ? ` at ${time}` : ""}` : `Pickup: ${pickup || "ASAP"}`,
    kind === "catering" && guests ? `Guests: ${guests}` : null,
    notes ? `Notes: ${notes}` : null,
    ...(kind === "order"
      ? [
          ``,
          ...(lines ?? []).map((l) => `${l.qty} x ${l.name} — ${money(l.qty * l.price)}`),
          `Subtotal: ${money(subtotal)}`,
          `Tax (est.): ${money(tax)}`,
          `Total: ${money(total)} (${payment || "Pay at pickup"})`,
        ]
      : []),
    ``,
    `Demo routing: this went to the builder's inbox, not the restaurant, until the owner accepts.`,
    `— Best BBQ online ordering (built by Prime Mind Intelligence)`,
  ]
    .filter(Boolean)
    .join("\n");

  const routed = await sendResend(
    ROUTED_EMAIL,
    kind === "catering"
      ? `🔥 [Demo] Best BBQ catering inquiry ${number || ""}: ${date}`
      : `🔥 [Demo] Best BBQ order ${number || ""}: ${money(total)}`,
    text,
  );

  let customer = { sent: false, reason: "no_customer_email" as string };
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    customer = await sendResend(
      email,
      kind === "catering"
        ? `Best BBQ catering inquiry received — ${date}`
        : `Best BBQ order ${number || ""} received`,
      [
        `Hi ${name.split(" ")[0]},`,
        ``,
        kind === "catering"
          ? `Thanks! Your catering inquiry for ${date}${time ? ` at ${time}` : ""} was received. Confirmation: ${number || "-"}`
          : `Thanks! Your pickup order ${number || ""} was received. Total: ${money(total)} (${payment || "Pay at pickup"}).`,
        `Best BBQ, 716 State St, Santa Barbara · (805) 770-2444`,
      ].join("\n"),
    );
  }

  return NextResponse.json({
    ok: true,
    emailSent: routed.sent,
    emailReason: routed.reason,
    customerEmailSent: customer.sent,
    routedTo: "demo inbox",
  });
}
