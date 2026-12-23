"use client";

import { useMemo, useRef, useState } from "react";

const PHONE = "(805) 962-9300";
const TEL = "tel:+18059629300";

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

  const total = useMemo(
    () => MENU.reduce((s, i) => s + (cart[i.id] || 0) * i.price, 0),
    [cart]
  );
  const cartLines = MENU.filter((i) => cart[i.id]);

  function add(id: string, n = 1) {
    setCart((c) => ({ ...c, [id]: (c[id] || 0) + n }));
  }

  function reply(qRaw: string): string {
    const q = qRaw.toLowerCase();
    const es = lang === "es" || /hola|gracias|cuánto|cuanto|horario|dónde|donde|quiero|tienen/.test(q);
    const t = (en: string, sp: string) => (es ? sp : en);

    // order intent
    if (/(add|order|want|quiero|agrega|dame|pon)/.test(q)) {
      const found = MENU.filter((i) => i.keywords.some((k) => q.includes(k)));
      if (found.length) {
        found.forEach((i) => add(i.id));
        const names = found.map((i) => i.name).join(", ");
        return t(
          `Added ${names} to your sample order ✅ Check the order box below — then call ${PHONE} to place it for pickup. Anything else?`,
          `Agregué ${names} a tu orden de ejemplo ✅ Revisa la caja de orden abajo y llama al ${PHONE} para recoger. ¿Algo más?`
        );
      }
    }
    if (/(hour|open|close|horario|abierto|cierra|cuándo|cuando)/.test(q))
      return t(
        "We're listed open every day, 10:00 AM – 8:00 PM at 409 State St. (Owner to confirm holiday hours.)",
        "Abrimos todos los días, 10:00 AM – 8:00 PM en 409 State St. (Horario de días festivos por confirmar.)"
      );
    if (/(where|location|address|parking|directions|dónde|donde|dirección|estacionamiento)/.test(q))
      return t(
        "Find us at 409 State St, Santa Barbara, CA 93101 — right on State Street, an easy walk from the waterfront. Tap “Directions” on this page for the map.",
        "Estamos en 409 State St, Santa Barbara, CA 93101 — en plena State Street, cerca del mar. Toca “Directions” para el mapa."
      );
    if (/(quesabirria|birria)/.test(q))
      return t(
        "Quesabirria is our star ⭐ Three handmade maíz tortillas with juicy birria and melted cheese, plus consomé to dip. Sample price $12.99. Say “add quesabirria” and I'll start your order.",
        "La quesabirria es nuestra estrella ⭐ Tres tortillas de maíz hechas a mano con birria jugosa y queso, con consomé para mojar. Precio de ejemplo $12.99. Di “quiero quesabirria” para empezar tu orden."
      );
    if (/(cater|party|event|office|people|personas|fiesta|evento)/.test(q))
      return t(
        "We'd love to cater 🎉 Tell me the date and how many people, or call " + PHONE + " and we'll build a taco-bar plan for your office or party.",
        "¡Con gusto hacemos catering! 🎉 Dime la fecha y cuántas personas, o llama al " + PHONE + "."
      );
    if (/(menu|price|cost|how much|cuánto|cuanto|precio|menú)/.test(q))
      return t(
        "Favorites: 3 Quesabirria Tacos $12.99 · Street Taco $3.50 · Super Burrito $15.50 · 805 Burrito $17.99 · Taco Combo $13.50. (Sample menu — owner to confirm final prices.) Full menu is on this page 👇",
        "Favoritos: 3 Quesabirria $12.99 · Taco $3.50 · Super Burrito $15.50 · 805 Burrito $17.99 · Combo $13.50. (Menú de ejemplo — precios por confirmar.)"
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
      `Good question! In the live version I answer from the owner's approved menu and hours. For now, call ${PHONE} — or ask me about menu, hours, quesabirria or catering.`,
      `¡Buena pregunta! En la versión real respondo con el menú aprobado por el dueño. Por ahora llama al ${PHONE}.`
    );
  }

  function send(text?: string) {
    const q = (text ?? input).trim();
    if (!q) return;
    setInput("");
    setMsgs((m) => [...m, { from: "user", text: q }, { from: "bot", text: reply(q) }]);
    setTimeout(() => chatRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 60);
  }

  const chips = ["Are you open?", "Add quesabirria", "Menu & prices", "Catering for 30 people", "¿Dónde están?"];

  return (
    <div className="bg-[#FFF7EA] text-[#2B1608] min-h-screen">
      {/* Demo banner */}
      <div className="pt-24 bg-[#7A1E12] text-[#FFE9C9] text-center text-[13px] sm:text-sm font-semibold px-4 py-2.5">
        Concept demo built free by Prime Mind Intelligence — not the official website yet.
      </div>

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
          Sample menu from public listings — owner to confirm final items &amp; prices.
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

        {/* Sample order box */}
        <div className="mt-8 bg-[#2B1608] text-[#FFE9C9] rounded-3xl p-6">
          <h3 className="font-black text-xl mb-3">Your sample order</h3>
          {cartLines.length === 0 ? (
            <p className="text-[#FFE9C9]/70 text-sm">Tap “Add to order” — or ask Mena AI below. This demo builds your list; the shop confirms by phone.</p>
          ) : (
            <>
              <ul className="space-y-1.5 text-sm">
                {cartLines.map((i) => (
                  <li key={i.id} className="flex justify-between">
                    <span>{cart[i.id]} × {i.name}</span>
                    <span>{money(cart[i.id] * i.price)}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-white/15 mt-4 pt-3 flex justify-between font-black text-lg">
                <span>Sample total</span><span>{money(total)}</span>
              </div>
              <a href={TEL} className="mt-4 inline-block px-7 py-3 rounded-full bg-[#E07B2A] text-white font-black">
                📞 Call {PHONE} to place pickup
              </a>
              <button onClick={() => setCart({})} className="ml-3 text-sm underline text-[#FFE9C9]/70">Clear</button>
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
                <button key={l} onClick={() => setLang(l)} className={`px-4 py-1.5 rounded-full ${lang === l ? "bg-[#B33A1F] text-white" : "text-[#7A5A43]"}`}>
                  {l === "en" ? "English" : "Español"}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[#7A5A43] text-sm mb-6">
            Answers customers day &amp; night — menu, hours, catering — and builds their order. Demo agent: answers from sample info only.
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
          <p className="text-center text-xs text-[#A07B5C] mt-4">Powered by Prime Mind Intelligence — concept demo</p>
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
          <p className="text-[#6B4A33] mb-1">Open daily <b>10:00 AM – 8:00 PM</b> <span className="text-xs">(listed hours — owner to confirm)</span></p>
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

      {/* Reviews */}
      <section className="max-w-3xl mx-auto px-5 pb-14 text-center">
        <h2 className="text-3xl font-black mb-4">Customers already love the food ⭐</h2>
        <p className="text-[#6B4A33] leading-relaxed">
          The Taqueria Mena family holds a <b>4.7-star DoorDash rating with 700+ ratings</b> at its
          San Andres St location. This State Street shop deserves the same spotlight — with its own
          website, reviews and ordering, new customers can find it as easily as regulars do.
        </p>
      </section>

      {/* Owner view */}
      <section className="bg-[#2B1608] text-[#FFE9C9]">
        <div className="max-w-5xl mx-auto px-5 py-12">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-2xl font-black">👀 For the owner: what this does for sales</h2>
            <button onClick={() => setOwner(!owner)} className="px-5 py-2.5 rounded-full bg-[#E07B2A] text-white font-black text-sm">
              {owner ? "Hide owner view" : "Show owner view"}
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
                Built free as a concept by <b>Prime Mind Intelligence</b> · primemindintelligence.com/local-business · hello@primemindintelligence.com
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
