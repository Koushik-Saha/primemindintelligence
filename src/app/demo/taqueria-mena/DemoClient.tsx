"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const PHONE = "(805) 962-9300";
const TEL = "tel:+18059629300";
const TAX_RATE = 0.0875; // Santa Barbara estimated sales tax
const CART_KEY = "taqueria-mena-cart-v1";
const ORDER_KEY = "taqueria-mena-last-order-v1";

type Item = { id: string; name: string; desc: string; price: number; tag?: string; keywords: string[] };

const MENU: Item[] = [
  { id: "quesabirria", name: "3 Quesabirria Tacos", desc: "Juicy birria, melted cheese, handmade maíz tortillas, consomé for dipping.", price: 12.99, tag: "Most loved", keywords: ["quesabirria", "birria"] },
  { id: "taco", name: "Street Taco", desc: "Choice of meat, onion, cilantro, radish & lime on handmade maíz.", price: 3.5, keywords: ["taco", "street taco"] },
  { id: "fish", name: "Fish Taco", desc: "Fresh fish, cabbage, crema and salsa — a State Street favorite.", price: 4.99, keywords: ["fish"] },
  { id: "shrimp", name: "Shrimp Taco", desc: "Shrimp, fresh toppings and house salsa.", price: 5.49, keywords: ["shrimp", "camaron", "camarón"] },
  { id: "super", name: "Super Burrito", desc: "Rice, beans, cheese, choice of meat, onion, cilantro, avocado & sour cream.", price: 15.5, tag: "Big & filling", keywords: ["super burrito", "burrito"] },
  { id: "805", name: "805 Burrito", desc: "Wrapped in cheese with jalapeño slices. Rice, beans, meat, onion & cilantro.", price: 17.99, keywords: ["805"] },
  { id: "combo", name: "Taco Combo Plate", desc: "Tacos with rice and beans — the full plate.", price: 13.5, keywords: ["combo", "plate", "plato"] },
  { id: "huarache", name: "Huarache", desc: "Handmade maíz base with beans, meat, cheese and fresh toppings.", price: 9.5, keywords: ["huarache"] },
];

type Msg = { from: "bot" | "user"; text: string };
type View = "menu" | "cart" | "checkout" | "confirmation";
type Order = {
  number: string;
  name: string;
  phone: string;
  pickup: string;
  notes: string;
  payment: string;
  lines: { name: string; qty: number; price: number }[];
  subtotal: number;
  tax: number;
  total: number;
  placedAt: string;
  emailSent?: boolean;
};

const money = (n: number) => `$${n.toFixed(2)}`;

export default function DemoClient() {
  const [lang, setLang] = useState<"en" | "es">("en");
  const [owner, setOwner] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "bot", text: "¡Hola! I'm Mena, your AI assistant 🌮 Ask me about the menu, hours, catering — or say “add quesabirria” to start an order." },
  ]);
  const chatRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("menu");
  const [order, setOrder] = useState<Order | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", pickup: "ASAP (15–20 min)", scheduled: "", notes: "", payment: "Pay at pickup" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");
  const [placing, setPlacing] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function showToast(text: string) {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }
  const [hydrated, setHydrated] = useState(false);

  // Restore cart + last order after refresh
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as Record<string, number>;
        const clean: Record<string, number> = {};
        MENU.forEach((i) => { if (parsed[i.id] > 0) clean[i.id] = Math.min(99, Math.floor(parsed[i.id])); });
        setCart(clean);
      }
      const savedOrder = localStorage.getItem(ORDER_KEY);
      if (savedOrder) setOrder(JSON.parse(savedOrder) as Order);
    } catch { /* ignore */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* ignore */ } }
  }, [cart, hydrated]);

  const subtotal = useMemo(
    () => MENU.reduce((s, i) => s + (cart[i.id] || 0) * i.price, 0),
    [cart]
  );
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const count = MENU.reduce((s, i) => s + (cart[i.id] || 0), 0);
  const cartLines = MENU.filter((i) => cart[i.id]);

  function add(id: string, n = 1, quiet = false) {
    setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] || 0) + n) }));
    if (!quiet && n > 0) {
      const item = MENU.find((i) => i.id === id);
      if (item) showToast(`✅ Added ${item.name} — tap View cart to checkout`);
    }
  }
  function setQty(id: string, qty: number) {
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id]; else next[id] = Math.min(99, qty);
      return next;
    });
  }

  async function placeOrder() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Please enter your name.";
    if (form.phone.replace(/\D/g, "").length < 7) e.phone = "Please enter a valid phone number.";
    if (form.pickup === "Scheduled") {
      if (!form.scheduled) e.scheduled = "Pick a pickup time.";
      else {
        const [h, m] = form.scheduled.split(":").map(Number);
        if (h < 10 || h > 20 || (h === 20 && m > 0)) e.scheduled = "Pickup must be between 10:00 AM and 8:00 PM.";
      }
    }
    if (cartLines.length === 0) e.cart = "Your cart is empty.";
    setErrors(e);
    if (Object.keys(e).length) { showToast("⚠️ Please fix the highlighted fields"); return; }
    const placed: Order = {
      number: "TM-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      pickup: form.pickup === "Scheduled" ? `Scheduled today: ${form.scheduled}` : form.pickup,
      notes: form.notes.trim(),
      payment: form.payment,
      lines: cartLines.map((i) => ({ name: i.name, qty: cart[i.id], price: i.price })),
      subtotal, tax, total,
      placedAt: new Date().toLocaleString(),
    };
    setPlacing(true);
    try {
      const res = await fetch("/api/demo/taqueria-mena/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(placed),
      });
      const data = await res.json().catch(() => ({}));
      placed.emailSent = Boolean(data?.emailSent);
    } catch {
      placed.emailSent = false;
    }
    setPlacing(false);
    setOrder(placed);
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(placed)); } catch { /* ignore */ }
    setCart({});
    setView("confirmation");
    showToast(`✅ Order ${placed.number} placed`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function smsHref(o: Order) {
    const body = [
      `Hi Taqueria Mena! Pickup order ${o.number} for ${o.name} (${o.phone})`,
      ...o.lines.map((l) => `${l.qty} x ${l.name} - ${money(l.qty * l.price)}`),
      `Pickup: ${o.pickup}`,
      o.notes ? `Notes: ${o.notes}` : "",
      `Total (est. incl. tax): ${money(o.total)} - ${o.payment}`,
    ].filter(Boolean).join("\n");
    return `sms:+18059629300?&body=${encodeURIComponent(body)}`;
  }

  function reply(qRaw: string): string {
    const q = qRaw.toLowerCase();
    const es = lang === "es" || /hola|gracias|cuánto|cuanto|horario|dónde|donde|quiero|tienen/.test(q);
    const t = (en: string, sp: string) => (es ? sp : en);

    // checkout intent
    if (/(checkout|check out|pay|cart|pagar|carrito)/.test(q)) {
      setTimeout(() => setView("cart"), 400);
      return t(
        "Opening your cart 🛒 Tap Checkout, add your name and phone, and place your pickup order.",
        "Abriendo tu carrito 🛒 Toca Checkout, agrega tu nombre y teléfono, y confirma tu orden."
      );
    }
    // order intent
    if (/(add|order|want|quiero|agrega|dame|pon)/.test(q)) {
      const found = MENU.filter((i) => i.keywords.some((k) => q.includes(k)));
      if (found.length) {
        found.forEach((i) => add(i.id, 1, true));
        showToast(`✅ Added to cart — tap View cart to checkout`);
        const names = found.map((i) => i.name).join(", ");
        return t(
          `Added ${names} to your cart ✅ Tap the cart button at the bottom to checkout for pickup. Anything else?`,
          `Agregué ${names} a tu carrito ✅ Toca el botón del carrito abajo para pagar y recoger. ¿Algo más?`
        );
      }
    }
    if (/(hour|open|close|horario|abierto|cierra|cuándo|cuando)/.test(q))
      return t(
        "We're open every day, 10:00 AM – 8:00 PM at 409 State St. Come hungry! 🌮",
        "Abrimos todos los días, 10:00 AM – 8:00 PM en 409 State St. ¡Te esperamos! 🌮"
      );
    if (/(where|location|address|parking|directions|dónde|donde|dirección|estacionamiento)/.test(q))
      return t(
        "Find us at 409 State St, Santa Barbara, CA 93101 — right on State Street, an easy walk from the waterfront. Tap “Directions” on this page for the map.",
        "Estamos en 409 State St, Santa Barbara, CA 93101 — en plena State Street, cerca del mar. Toca “Directions” para el mapa."
      );
    if (/(quesabirria|birria)/.test(q))
      return t(
        "Quesabirria is our star ⭐ Three handmade maíz tortillas with juicy birria and melted cheese, plus consomé to dip. Only $12.99. Say “add quesabirria” and I'll start your order.",
        "La quesabirria es nuestra estrella ⭐ Tres tortillas de maíz hechas a mano con birria jugosa y queso, con consomé para mojar. Solo $12.99. Di “quiero quesabirria” para empezar tu orden."
      );
    if (/(cater|party|event|office|people|personas|fiesta|evento)/.test(q))
      return t(
        "We'd love to cater 🎉 Tell me the date and how many people, or call " + PHONE + " and we'll build a taco-bar plan for your office or party.",
        "¡Con gusto hacemos catering! 🎉 Dime la fecha y cuántas personas, o llama al " + PHONE + "."
      );
    if (/(menu|price|cost|how much|cuánto|cuanto|precio|menú)/.test(q))
      return t(
        "Favorites: 3 Quesabirria Tacos $12.99 · Street Taco $3.50 · Super Burrito $15.50 · 805 Burrito $17.99 · Taco Combo $13.50. Full menu is on this page 👇",
        "Favoritos: 3 Quesabirria $12.99 · Taco $3.50 · Super Burrito $15.50 · 805 Burrito $17.99 · Combo $13.50. El menú completo está en esta página 👇"
      );
    if (/(vegetarian|vegan|veggie|vegetariano)/.test(q))
      return t(
        "Ask us about bean, cheese and veggie options — handmade maíz tortillas make everything better. Call " + PHONE + " for today's veggie choices.",
        "Pregunta por opciones de frijoles, queso y vegetales. Llama al " + PHONE + " para las opciones de hoy."
      );
    if (/(phone|call|number|teléfono|telefono|llamar)/.test(q))
      return t(`Call us at ${PHONE} — tap “Call to order” on this page.`, `Llámanos al ${PHONE}.`);
    if (/(thank|gracias)/.test(q))
      return t("¡De nada! See you on State Street 🌮", "¡De nada! Nos vemos en State Street 🌮");
    if (/(hi|hello|hola|hey)/.test(q))
      return t(
        "¡Hola! Hungry? Try the quesabirria, or ask me about hours, menu or catering.",
        "¡Hola! ¿Hambre? Prueba la quesabirria, o pregúntame por horario, menú o catering."
      );
    return t(
      `Good question! For that one, call us at ${PHONE} and we’ll help you right away — or ask me about menu, hours, quesabirria or catering.`,
      `¡Buena pregunta! Para eso, llámanos al ${PHONE} y te ayudamos enseguida.`
    );
  }

  function send(text?: string) {
    const q = (text ?? input).trim();
    if (!q) return;
    setInput("");
    setMsgs((m) => [...m, { from: "user", text: q }, { from: "bot", text: reply(q) }]);
    setTimeout(() => chatRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 60);
  }

  const chips = lang === "es" ? ["¿Están abiertos?", "Quiero quesabirria", "Menú y precios", "Catering para 30 personas", "¿Dónde están?"] : ["Are you open?", "Add quesabirria", "Menu & prices", "Catering for 30 people", "¿Dónde están?"];

  return (
    <div className="bg-[#FFF7EA] text-[#2B1608] min-h-screen">
      {/* Hero */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#B33A1F] via-[#C8501F] to-[#E07B2A] text-white">
        <div className="max-w-5xl mx-auto px-5 py-14 sm:py-20 text-center">
          <p className="tracking-[0.25em] uppercase text-[11px] font-black text-[#FFD9A0] mb-4">
            409 State St · Santa Barbara
          </p>
          <h1 className="text-5xl sm:text-7xl font-black leading-[0.95] mb-4">
            Taqueria<br />Mena 🌮
          </h1>
          <p className="text-lg sm:text-2xl font-semibold text-[#FFE9C9] max-w-2xl mx-auto mb-3">
            Quesabirria, handmade maíz tortillas &amp; real Mexican flavor — right on State Street.
          </p>
          <p className="text-white/85 mb-8">Open daily 10 AM – 8 PM · {PHONE}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={TEL} className="px-7 py-3.5 rounded-full bg-white text-[#B33A1F] font-black shadow-lg">📞 Call to order</a>
            <a href="#menu" className="px-7 py-3.5 rounded-full bg-[#2E7D32] text-white font-black shadow-lg">See menu</a>
            <a href="#assistant" className="px-7 py-3.5 rounded-full border-2 border-white/70 text-white font-black">💬 Ask Mena AI</a>
          </div>
          <p className="mt-8 text-sm text-[#FFE9C9]">
            ⭐ The Taqueria Mena family is rated <b>4.7 on DoorDash (700+ ratings)</b> at its San Andres St location.
          </p>
        </div>
      </header>

      {/* Menu */}
      <section id="menu" className="max-w-5xl mx-auto px-5 py-14">
        <h2 className="text-3xl sm:text-4xl font-black text-center mb-2">Favorites</h2>
        <p className="text-center text-[#7A5A43] mb-10 text-sm">
          Handmade maíz tortillas, fresh salsas, generous portions. Prices may vary in store.
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          {MENU.map((i) => (
            <article key={i.id} className="bg-white rounded-3xl p-5 shadow-sm border border-[#F0DFC4] flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-black text-lg">{i.name}</h3>
                <span className="font-black text-[#B33A1F] whitespace-nowrap">{money(i.price)}</span>
              </div>
              {i.tag && <span className="mt-1 w-fit text-[11px] font-black uppercase tracking-wider bg-[#FFE3B3] text-[#8A4B00] px-2.5 py-1 rounded-full">{i.tag}</span>}
              <p className="text-[#6B4A33] text-sm mt-2 flex-1">{i.desc}</p>
              <button onClick={() => add(i.id)} className="mt-4 self-start px-5 py-2.5 rounded-full bg-[#B33A1F] text-white font-bold text-sm active:scale-95 transition">
                + Add to order{cart[i.id] ? ` (${cart[i.id]})` : ""}
              </button>
            </article>
          ))}
        </div>

        {/* Order box */}
        <div className="mt-8 bg-[#2B1608] text-[#FFE9C9] rounded-3xl p-6">
          <h3 className="font-black text-xl mb-3">🛒 Your cart</h3>
          {cartLines.length === 0 ? (
            <p className="text-[#FFE9C9]/70 text-sm">Your cart is empty. Tap “Add to order” — or ask Mena below — then checkout for pickup.</p>
          ) : (
            <>
              <ul className="space-y-2 text-sm">
                {cartLines.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3">
                    <span className="flex-1">{i.name}</span>
                    <span className="flex items-center gap-2">
                      <button aria-label={`Remove one ${i.name}`} onClick={() => setQty(i.id, cart[i.id] - 1)} className="w-8 h-8 rounded-full bg-white/10 font-black">−</button>
                      <b className="w-5 text-center">{cart[i.id]}</b>
                      <button aria-label={`Add one ${i.name}`} onClick={() => setQty(i.id, cart[i.id] + 1)} className="w-8 h-8 rounded-full bg-white/10 font-black">+</button>
                    </span>
                    <span className="w-16 text-right">{money(cart[i.id] * i.price)}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-white/15 mt-4 pt-3 space-y-1 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                <div className="flex justify-between text-[#FFE9C9]/70"><span>Tax (est. 8.75%)</span><span>{money(tax)}</span></div>
                <div className="flex justify-between font-black text-lg"><span>Total</span><span>{money(total)}</span></div>
              </div>
              <button onClick={() => setView("checkout")} className="mt-4 w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#E07B2A] text-white font-black text-base active:scale-95 transition">
                Checkout → {money(total)}
              </button>
              <button onClick={() => { setCart({}); showToast("🗑️ Cart cleared"); }} className="ml-3 text-sm underline text-[#FFE9C9]/70">Clear cart</button>
            </>
          )}
        </div>
      </section>

      {/* AI assistant */}
      <section id="assistant" className="bg-[#FFF1D6] border-y border-[#F0DFC4]">
        <div className="max-w-3xl mx-auto px-5 py-14">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
            <h2 className="text-3xl font-black">💬 Ask Mena — AI assistant</h2>
            <div className="flex rounded-full bg-white border border-[#E8D2AE] p-1 text-sm font-bold">
              {(["en", "es"] as const).map((l) => (
                <button key={l} onClick={() => { setLang(l); showToast(l === "es" ? "🇪🇸 Español activado — pregúntame lo que quieras" : "🇺🇸 English on — ask me anything"); setMsgs((m) => [...m, { from: "bot", text: l === "es" ? "¡Perfecto! Ahora te respondo en español 🇪🇸 Pregúntame por el menú, horario o catering — o di “quiero quesabirria”." : "Perfect! I'll reply in English now 🇺🇸 Ask me about the menu, hours or catering — or say “add quesabirria”." }]); setTimeout(() => chatRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 60); }} className={`px-4 py-1.5 rounded-full ${lang === l ? "bg-[#B33A1F] text-white" : "text-[#7A5A43]"}`}>
                  {l === "en" ? "English" : "Español"}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[#7A5A43] text-sm mb-6">
            Menu, hours, catering, directions — ask anytime, in English or Spanish. Mena can also build your pickup order.
          </p>
          <div ref={chatRef} className="bg-white rounded-3xl border border-[#F0DFC4] shadow-sm h-80 overflow-y-auto p-4 space-y-3">
            {msgs.map((m, idx) => (
              <div key={idx} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed ${m.from === "user" ? "bg-[#B33A1F] text-white rounded-br-md" : "bg-[#FFF1D6] text-[#2B1608] rounded-bl-md"}`}>
                  {m.text}
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            {chips.map((c) => (
              <button key={c} onClick={() => send(c)} className="px-4 py-2 rounded-full bg-white border border-[#E8D2AE] text-sm font-semibold active:scale-95 transition">{c}</button>
            ))}
          </div>
          <form
            className="flex gap-2 mt-4"
            onSubmit={(e) => { e.preventDefault(); send(); }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={lang === "es" ? "Pregunta algo… ej. quiero quesabirria" : "Ask something… e.g. add a super burrito"}
              className="flex-1 min-w-0 px-5 py-3.5 rounded-full border border-[#E8D2AE] bg-white text-[15px] outline-none focus:border-[#B33A1F]"
            />
            <button type="submit" className="px-6 py-3.5 rounded-full bg-[#2E7D32] text-white font-black">Send</button>
          </form>
        </div>
      </section>

      {/* Catering + Visit */}
      <section className="max-w-5xl mx-auto px-5 py-14 grid sm:grid-cols-2 gap-5">
        <article className="bg-[#2E7D32] text-white rounded-3xl p-7">
          <h2 className="text-2xl font-black mb-3">🎉 Catering &amp; big orders</h2>
          <p className="text-white/85 mb-5">Office lunch, party, family event — taco bars and burrito trays for 10 to 100 people. Tell Mena AI your date and group size, or call us.</p>
          <a href={TEL} className="inline-block px-6 py-3 rounded-full bg-white text-[#2E7D32] font-black">📞 {PHONE}</a>
        </article>
        <article className="bg-white rounded-3xl p-7 border border-[#F0DFC4] shadow-sm">
          <h2 className="text-2xl font-black mb-3">📍 Visit us</h2>
          <p className="text-[#6B4A33] mb-1"><b>409 State St</b>, Santa Barbara, CA 93101</p>
          <p className="text-[#6B4A33] mb-1">Open daily <b>10:00 AM – 8:00 PM</b></p>
          <p className="text-[#6B4A33] mb-5">{PHONE}</p>
          <a
            href="https://www.google.com/maps/search/?api=1&query=Taqueria+Mena+409+State+St+Santa+Barbara+CA"
            target="_blank" rel="noreferrer"
            className="inline-block px-6 py-3 rounded-full bg-[#B33A1F] text-white font-black"
          >
            Directions →
          </a>
        </article>
      </section>

      {/* Google Reviews */}
      <section className="max-w-5xl mx-auto px-5 pb-16">
        <div className="text-center mb-8">
          <p className="text-sm font-black tracking-widest text-[#B33A1F] mb-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white border border-[#F0DFC4] shadow-sm font-black">
              <span className="text-[#4285F4]">G</span>
            </span>{" "}
            GOOGLE REVIEWS
          </p>
          <h2 className="text-3xl sm:text-4xl font-black mb-3">Customers already love the food ⭐</h2>
          <p className="text-[#6B4A33] leading-relaxed max-w-2xl mx-auto">
            <b className="text-[#2B1608]">4.6 ★ from 55 Google reviews</b> at our sister location,
            1501 San Andres St — and <b className="text-[#2B1608]">4.7 on DoorDash (700+ ratings)</b>.
            Same family, same recipes, now on State Street.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { name: "Ashely", date: "July 2026", quote: "Best shrimp tacos in SB! They’re open late too… the price is great…" },
            { name: "Collin", date: "July 2026", quote: "The best tacos I’ve had in Santa Barbara… The meat is juicy, perfectly seasoned, and packed with flavor." },
            { name: "Andrew", date: "May 2026", quote: "Excellent tacos and super friendly staff" },
            { name: "Maria", date: "March 2026", quote: "Very good food, I loved their burritos and mulitas, good flavor and overall service." },
            { name: "Vanessa", date: "May 2025", quote: "The huaraches are delicious, and the quesabirria tacos were yummy… Everything was fresh, delicious, and definitely homemade." },
            { name: "Carlos", date: "May 2025", quote: "Me and my family always come to eat here and the food is always fresh and hot… I recomend the Handmade Quesadillas and the Quesabirrias. 5 Stars" },
          ].map((r) => (
            <article key={r.name + r.date} className="bg-white rounded-3xl p-6 border border-[#F0DFC4] shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[#F59E0B] tracking-wide" aria-label="5 out of 5 stars">★★★★★</span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6B4A33]">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white border border-[#F0DFC4] font-black text-[#4285F4]">G</span>
                  Google
                </span>
              </div>
              <p className="text-[#3D2412] leading-relaxed flex-1">“{r.quote}”</p>
              <p className="mt-4 text-sm">
                <b>{r.name}</b> <span className="text-[#6B4A33]">· {r.date} · San Andres St location</span>
              </p>
            </article>
          ))}
        </div>
        <p className="text-center mt-8">
          <a
            href="https://www.google.com/maps/search/?api=1&query=Taqueria+Mena+1501+San+Andres+St+Santa+Barbara+CA"
            target="_blank" rel="noreferrer"
            className="inline-block px-6 py-3 rounded-full bg-[#B33A1F] text-white font-black"
          >
            Read more on Google →
          </a>
        </p>
      </section>

      {/* Owner view */}
      <section className="bg-[#2B1608] text-[#FFE9C9]">
        <div className="max-w-5xl mx-auto px-5 py-8">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-base font-bold text-[#FFE9C9]/80">For the owner</h2>
            <button onClick={() => { setOwner(!owner); showToast(owner ? "Owner view hidden" : "👋 Owner view — sample tools for the owner"); }} className="text-sm underline text-[#FFE9C9]/70">
              {owner ? "Hide" : "Owner view"}
            </button>
          </div>
          {owner && (
            <div className="grid sm:grid-cols-3 gap-4 mt-8 text-left">
              <article className="bg-white/[0.06] border border-white/10 rounded-3xl p-5">
                <h3 className="font-black mb-2">📲 Missed-call text <span className="text-xs font-semibold text-[#FFD9A0]">(sample)</span></h3>
                <p className="text-sm text-[#FFE9C9]/80 leading-relaxed">“Sorry we missed your call at Taqueria Mena! 🌮 See the menu &amp; order pickup here: [link] — or reply and we'll help.”<br /><br />Busy lunch line ≠ lost customer.</p>
              </article>
              <article className="bg-white/[0.06] border border-white/10 rounded-3xl p-5">
                <h3 className="font-black mb-2">⭐ Review request <span className="text-xs font-semibold text-[#FFD9A0]">(sample)</span></h3>
                <p className="text-sm text-[#FFE9C9]/80 leading-relaxed">Counter QR + friendly text after pickup: “Enjoyed your quesabirria? A quick Google review helps our family shop a lot 🙏”<br /><br />More reviews → more tourists choose you.</p>
              </article>
              <article className="bg-white/[0.06] border border-white/10 rounded-3xl p-5">
                <h3 className="font-black mb-2">📈 Weekly report <span className="text-xs font-semibold text-[#FFD9A0]">(sample data)</span></h3>
                <ul className="text-sm text-[#FFE9C9]/80 space-y-1.5">
                  <li>Google searches: 412 <span className="text-green-300">▲ 18%</span></li>
                  <li>Calls: 96 · Missed recovered: 14</li>
                  <li>AI chats: 137 · Orders started: 58</li>
                  <li>New reviews: 11 · Rating 4.8 ⭐</li>
                  <li>Top question: “catering?” → we make it bigger next week.</li>
                </ul>
              </article>
              <p className="sm:col-span-3 text-sm text-[#FFE9C9]/70 leading-relaxed">
                If sales dip, we don't guess — the weekly numbers show whether it's searches, calls, reviews or slow hours, and we fix one thing every week.
              </p>
            </div>
          )}
        </div>
      </section>
      {/* Sticky cart button */}
      {count > 0 && view === "menu" && (
        <button
          onClick={() => setView("cart")}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-40 px-6 py-4 rounded-full bg-[#2E7D32] text-white font-black shadow-2xl flex items-center justify-between active:scale-[0.98] transition"
        >
          <span>🛒 View cart · {count} item{count === 1 ? "" : "s"}</span>
          <span>{money(total)}</span>
        </button>
      )}
      {count === 0 && order && view === "menu" && (
        <button onClick={() => setView("confirmation")} className="fixed bottom-4 right-4 z-40 px-5 py-3 rounded-full bg-[#2B1608] text-[#FFE9C9] font-bold shadow-2xl text-sm">
          ✅ Last order {order.number}
        </button>
      )}

      {/* Cart / Checkout / Confirmation sheet */}
      {view !== "menu" && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">
          <div className="bg-[#FFF7EA] w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-6 pb-8">
            {view === "cart" && (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-2xl font-black">🛒 Your cart</h2>
                  <button onClick={() => setView("menu")} className="px-4 py-2 rounded-full bg-white border border-[#E8D2AE] font-bold text-sm">← Back</button>
                </div>
                {cartLines.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-5xl mb-3">🌮</p>
                    <p className="font-bold mb-5">Your cart is empty.</p>
                    <button onClick={() => setView("menu")} className="px-7 py-3 rounded-full bg-[#B33A1F] text-white font-black">See menu</button>
                  </div>
                ) : (
                  <>
                    <ul className="space-y-3">
                      {cartLines.map((i) => (
                        <li key={i.id} className="bg-white rounded-2xl border border-[#F0DFC4] p-4">
                          <div className="flex justify-between gap-3">
                            <b>{i.name}</b><span className="font-black text-[#B33A1F]">{money(cart[i.id] * i.price)}</span>
                          </div>
                          <p className="text-sm text-[#7A5A43]">{money(i.price)} each</p>
                          <div className="flex items-center gap-3 mt-3">
                            <button aria-label={`Remove one ${i.name}`} onClick={() => setQty(i.id, cart[i.id] - 1)} className="w-9 h-9 rounded-full bg-[#FFF1D6] font-black text-lg">−</button>
                            <b className="w-6 text-center">{cart[i.id]}</b>
                            <button aria-label={`Add one ${i.name}`} onClick={() => setQty(i.id, cart[i.id] + 1)} className="w-9 h-9 rounded-full bg-[#FFF1D6] font-black text-lg">+</button>
                            <button onClick={() => setQty(i.id, 0)} className="ml-auto text-sm underline text-[#B33A1F] font-semibold">Remove</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 space-y-1 text-[15px]">
                      <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                      <div className="flex justify-between text-[#7A5A43]"><span>Tax (est. 8.75%)</span><span>{money(tax)}</span></div>
                      <div className="flex justify-between font-black text-xl border-t border-[#E8D2AE] pt-2"><span>Total</span><span>{money(total)}</span></div>
                    </div>
                    <button onClick={() => setView("checkout")} className="mt-6 w-full py-4 rounded-full bg-[#2E7D32] text-white font-black text-lg active:scale-[0.98] transition">
                      Checkout → {money(total)}
                    </button>
                    <button onClick={() => { setCart({}); showToast("🗑️ Cart cleared"); }} className="mt-3 w-full text-sm underline text-[#7A5A43]">Clear cart</button>
                  </>
                )}
              </>
            )}

            {view === "checkout" && (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-2xl font-black">Checkout</h2>
                  <button onClick={() => setView("cart")} className="px-4 py-2 rounded-full bg-white border border-[#E8D2AE] font-bold text-sm">← Cart</button>
                </div>
                {cartLines.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="font-bold mb-5">Your cart is empty — add something tasty first 🌮</p>
                    <button onClick={() => setView("menu")} className="px-7 py-3 rounded-full bg-[#B33A1F] text-white font-black">See menu</button>
                  </div>
                ) : (
                  <form onSubmit={(e) => { e.preventDefault(); placeOrder(); }} className="space-y-4">
                    <div className="bg-white rounded-2xl border border-[#F0DFC4] p-4 text-sm space-y-1">
                      {cartLines.map((i) => (
                        <div key={i.id} className="flex justify-between"><span>{cart[i.id]} × {i.name}</span><span>{money(cart[i.id] * i.price)}</span></div>
                      ))}
                      <div className="flex justify-between text-[#7A5A43]"><span>Tax (est.)</span><span>{money(tax)}</span></div>
                      <div className="flex justify-between font-black text-base border-t border-[#F0DFC4] pt-2"><span>Total at pickup</span><span>{money(total)}</span></div>
                    </div>
                    <label className="block">
                      <span className="font-bold text-sm">Your name *</span>
                      <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Maria" className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#E8D2AE] bg-white outline-none focus:border-[#B33A1F]" />
                      {errors.name && <span className="text-sm text-red-700 font-semibold">{errors.name}</span>}
                    </label>
                    <label className="block">
                      <span className="font-bold text-sm">Phone *</span>
                      <input type="tel" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(805) 555-0123" className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#E8D2AE] bg-white outline-none focus:border-[#B33A1F]" />
                      {errors.phone && <span className="text-sm text-red-700 font-semibold">{errors.phone}</span>}
                    </label>
                    <fieldset>
                      <legend className="font-bold text-sm mb-2">Pickup time</legend>
                      <div className="flex gap-2">
                        {["ASAP (15–20 min)", "Scheduled"].map((p) => (
                          <button type="button" key={p} onClick={() => setForm({ ...form, pickup: p })} className={`flex-1 py-3 rounded-full font-bold text-sm border ${form.pickup === p ? "bg-[#B33A1F] text-white border-[#B33A1F]" : "bg-white border-[#E8D2AE]"}`}>{p}</button>
                        ))}
                      </div>
                      {form.pickup === "Scheduled" && (
                        <>
                          <input type="time" value={form.scheduled} onChange={(e) => setForm({ ...form, scheduled: e.target.value })} className="mt-3 w-full px-4 py-3.5 rounded-2xl border border-[#E8D2AE] bg-white outline-none" />
                          {errors.scheduled && <span className="text-sm text-red-700 font-semibold">{errors.scheduled}</span>}
                        </>
                      )}
                    </fieldset>
                    <label className="block">
                      <span className="font-bold text-sm">Notes (optional)</span>
                      <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Extra salsa, no onion…" rows={2} className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-[#E8D2AE] bg-white outline-none focus:border-[#B33A1F]" />
                    </label>
                    <fieldset>
                      <legend className="font-bold text-sm mb-2">Payment</legend>
                      <div className="flex gap-2">
                        {["Pay at pickup", "Card at pickup"].map((p) => (
                          <button type="button" key={p} onClick={() => setForm({ ...form, payment: p })} className={`flex-1 py-3 rounded-full font-bold text-sm border ${form.payment === p ? "bg-[#2E7D32] text-white border-[#2E7D32]" : "bg-white border-[#E8D2AE]"}`}>{p}</button>
                        ))}
                      </div>
                      <p className="text-xs text-[#7A5A43] mt-2">No card needed online — pay when you pick up at 409 State St.</p>
                    </fieldset>
                    {errors.cart && <p className="text-sm text-red-700 font-semibold">{errors.cart}</p>}
                    <button type="submit" disabled={placing} className="w-full py-4 rounded-full bg-[#B33A1F] text-white font-black text-lg active:scale-[0.98] transition disabled:opacity-60">
                      {placing ? "Placing order…" : `Place pickup order · ${money(total)}`}
                    </button>
                    <p className="text-xs text-center text-[#7A5A43]">Demo routing: this order emails the demo inbox (builder), not the restaurant, until the owner accepts.</p>
                  </form>
                )}
              </>
            )}

            {view === "confirmation" && order && (
              <div className="text-center">
                <p className="text-6xl mb-3">✅</p>
                <h2 className="text-3xl font-black mb-1">Order placed!</h2>
                <p className="font-black text-[#B33A1F] text-xl mb-5">Order {order.number}</p>
                <div className="bg-white rounded-2xl border border-[#F0DFC4] p-5 text-left text-[15px] space-y-1.5">
                  {order.lines.map((l) => (
                    <div key={l.name} className="flex justify-between"><span>{l.qty} × {l.name}</span><span>{money(l.qty * l.price)}</span></div>
                  ))}
                  <div className="flex justify-between text-[#7A5A43]"><span>Tax (est.)</span><span>{money(order.tax)}</span></div>
                  <div className="flex justify-between font-black text-lg border-t border-[#F0DFC4] pt-2"><span>Total</span><span>{money(order.total)}</span></div>
                  <div className="border-t border-[#F0DFC4] pt-3 space-y-1 text-sm">
                    <p><b>Pickup:</b> {order.pickup} · 409 State St, Santa Barbara</p>
                    <p><b>Name:</b> {order.name} · {order.phone}</p>
                    <p><b>Payment:</b> {order.payment}</p>
                    {order.notes && <p><b>Notes:</b> {order.notes}</p>}
                  </div>
                </div>
                <div className="mt-4 rounded-2xl bg-[#FFF1D6] border border-[#E8D2AE] p-4 text-sm text-left">
                  {order.emailSent
                    ? <p>✅ <b>Order email sent to the demo inbox</b> (builder only — routed to the demo inbox, not the restaurant, until the owner accepts). Safe to test.</p>
                    : <p>⚠️ <b>Order saved on this device; email not sent</b> (demo inbox email unavailable right now). Nothing went to the real restaurant.</p>}
                </div>
                <p className="text-sm text-[#7A5A43] mt-5">After the owner accepts, these reach the <b>real restaurant</b> — don&apos;t tap them for a test order:</p>
                <a href={smsHref(order)} className="mt-3 block w-full py-4 rounded-full bg-white border-2 border-[#2E7D32] text-[#2E7D32] font-black text-lg">📲 Text order to real restaurant {PHONE}</a>
                <a href={TEL} className="mt-3 block w-full py-4 rounded-full bg-white border-2 border-[#B33A1F] text-[#B33A1F] font-black text-lg">📞 Call real restaurant to confirm</a>
                <button onClick={() => setView("menu")} className="mt-4 px-7 py-3 rounded-full bg-white border border-[#E8D2AE] font-bold">Back to menu</button>
              </div>
            )}
            {view === "confirmation" && !order && (
              <div className="text-center py-10">
                <p className="font-bold mb-5">No order yet.</p>
                <button onClick={() => setView("menu")} className="px-7 py-3 rounded-full bg-[#B33A1F] text-white font-black">See menu</button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div data-testid="toast" role="status" className="fixed bottom-24 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-[60] px-5 py-3.5 rounded-2xl bg-[#2B1608] text-[#FFE9C9] font-bold text-sm shadow-2xl text-center">
          {toast}
        </div>
      )}
      <div className="h-24 bg-[#2B1608]" aria-hidden="true" />
      <footer className="bg-[#2B1608] text-[#FFE9C9]/70 border-t border-white/10">
        <div className="max-w-5xl mx-auto px-5 py-6 flex flex-wrap items-center justify-between gap-2 text-sm">
          <p>Taqueria Mena · 409 State St, Santa Barbara, CA 93101 · {PHONE}</p>
          <p className="text-xs">Built by <a href="/local-business" className="underline hover:text-[#FFE9C9]">Prime Mind Intelligence</a></p>
        </div>
      </footer>
    </div>
  );
}
