import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Order notification for the Taqueria Mena demo.
// IMPORTANT ROUTING: demo orders go to Koushik (the builder) by default
// until the restaurant owner accepts the demo — NEVER to the restaurant,
// so a test order in front of the owner can never read as a real order.
// Flip TAQUERIA_MENA_DEMO_ORDER_EMAIL to the restaurant only after
// acceptance. Sends via Resend when RESEND_API_KEY + EMAIL_FROM are
// configured; otherwise honestly reports emailSent: false.

type Payload = {
  number?: string;
  name?: string;
  phone?: string;
  pickup?: string;
  notes?: string;
  payment?: string;
  lines?: { name: string; qty: number; price: number }[];
  subtotal?: number;
  tax?: number;
  total?: number;
};

const ROUTED_EMAIL =
  process.env.TAQUERIA_MENA_DEMO_ORDER_EMAIL || "koushik@koushiksaha.dev";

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
  const { number, name, phone, pickup, notes, payment, lines, subtotal, tax, total } = body;
  if (!name || !phone) {
    return NextResponse.json({ ok: false, error: "missing_fields" }, { status: 400 });
  }
  if (!lines || lines.length === 0) {
    return NextResponse.json({ ok: false, error: "empty_order" }, { status: 400 });
  }
  const money = (n?: number) => `$${(n ?? 0).toFixed(2)}`;
  const text = [
    `[DEMO ROUTING] New pickup order from the Taqueria Mena demo website`,
    ``,
    `Confirmation: ${number || "-"}`,
    `Customer: ${name}`,
    `Phone: ${phone}`,
    `Pickup: ${pickup || "ASAP"}`,
    notes ? `Notes: ${notes}` : null,
    ``,
    ...lines.map((l) => `${l.qty} x ${l.name} — ${money(l.qty * l.price)}`),
    `Subtotal: ${money(subtotal)}`,
    `Tax (est.): ${money(tax)}`,
    `Total: ${money(total)} (${payment || "Pay at pickup"})`,
    ``,
    `Demo routing: this went to the builder's inbox, not the restaurant, until the owner accepts.`,
    `— Taqueria Mena online ordering (built by Prime Mind Intelligence)`,
  ]
    .filter(Boolean)
    .join("\n");

  const routed = await sendResend(
    ROUTED_EMAIL,
    `🌮 [Demo] Taqueria Mena order ${number || ""}: ${money(total)}`,
    text,
  );

  return NextResponse.json({
    ok: true,
    emailSent: routed.sent,
    emailReason: routed.reason,
    routedTo: "demo inbox",
  });
}
