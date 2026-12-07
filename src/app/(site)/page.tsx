"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

/* ================= helpers ================= */

function nzd(n: number) {
  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

function IconBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sunday-peach-soft text-xl">
      {children}
    </div>
  );
}

/* VendorHub packs used by the savings calculator */
const PACKS = [
  { id: "starter", label: "Starter Pack", price: 649 },
  { id: "pro", label: "Pro Pack", price: 1990 },
  { id: "elite", label: "Elite Pack", price: 3990 },
] as const;

type PackId = (typeof PACKS)[number]["id"];

/* Soft pastel colours for the four "Sequence of sale" panels */
const stepTints = [
  "bg-blue-50",
  "bg-sunday-peach-soft",
  "bg-sunday-mint",
  "bg-sunday-butter",
];

/* ================= page ================= */

export default function Page() {
  const [calcOpen, setCalcOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Dual state for salePrice: raw string for display, number for calc
  const [salePriceRaw, setSalePriceRaw] = useState("1200000");
  const [salePrice, setSalePrice] = useState(1_200_000);
  const [commissionPct, setCommissionPct] = useState(2.5);
  const [packId, setPackId] = useState<PackId>("pro");

  const agentFee = useMemo(
    () => salePrice * (commissionPct / 100),
    [salePrice, commissionPct]
  );

  const selectedPack = PACKS.find((p) => p.id === packId) ?? PACKS[1];
  const vendorHubCost = selectedPack.price;
  const savings = Math.max(0, agentFee - vendorHubCost);

  // Share of the agent fee you keep (drives the progress bar)
  const savingsPct =
    agentFee > 0 ? Math.min(100, Math.max(0, (savings / agentFee) * 100)) : 0;

  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.body.style.overflow = calcOpen || isClosing ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [calcOpen, isClosing]);

  const requestClose = () => {
    if (!calcOpen || isClosing) return;
    setIsClosing(true);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setIsClosing(false);
      setCalcOpen(false);
    }, 220);
  };

  useEffect(() => {
    if (!calcOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calcOpen, isClosing]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  return (
    <div className="min-h-screen text-slate-900">
      <main>
        {/* ================= HERO ================= */}
        <section className="mx-auto max-w-7xl px-6 pt-20 grid gap-12 lg:grid-cols-2 items-center">
          <div>
            <p className="text-xs font-bold tracking-widest text-sunday-purple">
              SELL PRIVATELY IN NZ
            </p>

            <h1 className="mt-3 text-5xl leading-tight">
              Take control.
              <br />
              Save thousands{" "}
              <span className="text-sunday-purple">in agent fees.</span>
            </h1>

            <p className="mt-5 max-w-xl text-lg text-slate-600">
              Traditional real estate agencies are static. Our engine is
              kinetic. Built for the modern Kiwi vendor who demands more
              control, transparency, and value from their selling experience.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/auth/sign-up"
                className="rounded-full bg-sunday-purple px-7 py-3.5 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700"
              >
                Start selling now
              </Link>

              <button
                type="button"
                onClick={() => {
                  if (closeTimerRef.current)
                    window.clearTimeout(closeTimerRef.current);
                  setIsClosing(false);
                  setCalcOpen(true);
                }}
                className="rounded-full border border-slate-200 bg-white px-7 py-3.5 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
              >
                Calculate savings
              </button>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[32px] shadow-lg lg:rotate-1">
              <Image
                src="/images/hero-home.jpg"
                alt="Modern home"
                width={1200}
                height={800}
                className="object-cover"
                priority
              />
            </div>

            <div className="absolute -bottom-8 left-6 w-[270px] rounded-2xl bg-white p-5 shadow-2xl">
              <p className="text-xs font-bold tracking-widest text-sunday-purple">
                POTENTIAL SAVINGS
              </p>
              <p className="mt-1 text-2xl font-extrabold">$18k–$40k+</p>
              <p className="mt-1 text-xs text-slate-600">
                Depending on sale price &amp; commission
              </p>
            </div>
          </div>
        </section>

        {/* ================= PERFORMANCE EDGE ================= */}
        <section id="features" className="mx-auto max-w-7xl px-6 pt-32">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-3xl">The performance edge</h2>
              <p className="mt-2 max-w-2xl text-slate-600">
                A seller‑first toolkit built to remove agent overhead without
                removing structure or discipline.
              </p>
            </div>

            <div className="hidden sm:block text-slate-300 font-bold">
              V‑HUB/04
            </div>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            <div className="space-y-6">
              <div className="rounded-2xl bg-white p-7 shadow-md transition hover:-translate-y-1 hover:shadow-lg">
                <IconBox>💰</IconBox>
                <h3 className="mt-4 text-lg font-bold">Maximise savings</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Replace 2–5% commissions with a predictable, transparent cost.
                </p>
              </div>

              <div className="rounded-2xl bg-white p-7 shadow-md transition hover:-translate-y-1 hover:shadow-lg">
                <IconBox>🔍</IconBox>
                <h3 className="mt-4 text-lg font-bold">Complete transparency</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Real time tracking of leads, views and pricing data at your
                  fingertips.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-sunday-purple p-8 text-white shadow-xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-xl">
                🧠
              </div>
              <h3 className="mt-4 text-lg font-bold">Total DIY control</h3>
              <p className="mt-2 text-sm text-white/85">
                You control price, timing, open homes, and negotiation without
                relying on agents.
              </p>
            </div>

            <div className="flex items-end">
              <div className="w-full rounded-2xl bg-white p-7 shadow-md transition hover:-translate-y-1 hover:shadow-lg">
                <IconBox>⚙️</IconBox>
                <h3 className="mt-4 text-lg font-bold">Automated intelligence</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Auto‑replies, reminders, and prompts keep buyers moving.
                  Receive offers from buyers, counter offers, and close deals
                  with our secure, encrypted platform.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SEQUENCE OF SALE ================= */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-6 pt-28">
          <h2 className="text-3xl text-center">The sequence of sale</h2>
          <p className="mt-3 text-center text-slate-600 max-w-2xl mx-auto">
            A guided flow from preparation to close built specifically for
            private sellers.
          </p>

          <div className="mt-16 space-y-12">
            {[
              {
                n: "01",
                title: "Estimate savings",
                desc: "Use our savings calculator to see how much you could save by selling privately with VendorHub.",
              },
              {
                n: "02",
                title: "Set up your listing once",
                desc: "Create your listing, upload documents, and prepare marketing assets with structured guidance. We can syndicate to Trade Me, realestate.co.nz, HouGarden and social media channels.",
              },
              {
                n: "03",
                title: "Manage enquiries",
                desc: "Our kinetic hub filters buyer enquiries, lets you schedule open homes and manages leads through intelligent automation via a centralised omni-inbox.",
              },
              {
                n: "04",
                title: "Convert and close",
                desc: "Receive digital offers, compare terms and finalise sales and purchase contracts through our secure, encrypted platform. We can help you settle and handover smoothly and quickly.",
              },
            ].map(({ n, title, desc }, i) => (
              <div key={n} className="grid gap-8 lg:grid-cols-2 items-center">
                <div>
                  <div className="flex items-center gap-4">
                    <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-sunday-purple text-xl font-extrabold text-white">
                      {n}
                    </span>
                    <h3 className="text-xl font-bold">{title}</h3>
                  </div>
                  <p className="mt-4 max-w-md text-slate-600">{desc}</p>
                </div>

                <div className={"h-40 rounded-2xl " + stepTints[i % stepTints.length]} />
              </div>
            ))}
          </div>
        </section>

        {/* ================= CTA FOOTER ================= */}
        <section className="mx-auto mt-32 max-w-7xl px-6">
          <div className="rounded-[32px] bg-sunday-purple px-6 py-20 text-center text-white shadow-xl">
            <h2 className="text-4xl">
              Your sale starts <span className="text-sunday-peach">now.</span>
            </h2>
            <p className="mt-4 text-white/85">
              Start with the basics, upgrade anytime to learn with us or let us do it for you.
            </p>

            <div className="mt-8">
              <Link
                href="/auth/sign-up"
                className="inline-block rounded-full bg-white px-7 py-3.5 text-sm font-bold text-sunday-purple transition hover:-translate-y-0.5"
              >
                Start now
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ================= CALCULATOR OVERLAY ================= */}
      {(calcOpen || isClosing) && (
        <div className="fixed inset-0 z-50">
          <div
            className={
              "absolute inset-0 bg-slate-900/40 backdrop-blur-sm " +
              (isClosing ? "animate-vh-fade-out" : "animate-vh-fade-in")
            }
            onClick={requestClose}
          />

          <aside
            className={
              "absolute right-0 top-0 h-full w-full max-w-[760px] bg-background shadow-2xl sm:rounded-l-[32px] " +
              (isClosing ? "animate-vh-slide-out" : "animate-vh-slide-in")
            }
            onAnimationEnd={(e) => {
              if (e.target !== e.currentTarget) return;
              if (isClosing) {
                if (closeTimerRef.current)
                  window.clearTimeout(closeTimerRef.current);
                setIsClosing(false);
                setCalcOpen(false);
              }
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Savings calculator"
          >
            <div className="flex h-full flex-col overflow-y-auto p-8">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl">
                    Calculate your{" "}
                    <span className="text-sunday-purple">performance edge</span>
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-slate-600">
                    Predictive metrics for elite vendors. Compare traditional
                    agency pricing against the streamlined efficiency of
                    VendorHub NZ.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={requestClose}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm transition hover:text-sunday-purple"
                  aria-label="Close calculator"
                >
                  ✕
                </button>
              </div>

              <div className="mt-10 grid gap-8 lg:grid-cols-2">
                {/* LEFT: Inputs */}
                <div className="space-y-6">
                  {/* Estimated property value: no leading zeros */}
                  <div className="rounded-2xl bg-white p-6 shadow-sm">
                    <p className="text-xs font-bold tracking-widest text-slate-500">
                      ESTIMATED PROPERTY VALUE
                    </p>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={salePriceRaw}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "");
                        const stripped =
                          digits.replace(/^0+(?=\d)/, "") || "0";
                        setSalePriceRaw(stripped);
                        setSalePrice(Number(stripped));
                      }}
                      onBlur={() => {
                        if (!salePriceRaw || salePriceRaw === "0") {
                          setSalePriceRaw("0");
                          setSalePrice(0);
                        }
                      }}
                      className="mt-3 w-full bg-transparent text-2xl font-extrabold outline-none"
                    />
                  </div>

                  <div className="rounded-2xl bg-white p-6 shadow-sm">
                    <p className="text-xs font-bold tracking-widest text-slate-500">
                      AGENT COMMISSION %
                    </p>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={10}
                      value={commissionPct}
                      onChange={(e) =>
                        setCommissionPct(
                          Math.min(10, Math.max(0, Number(e.target.value || 0)))
                        )
                      }
                      className="mt-3 w-full bg-transparent text-2xl font-extrabold outline-none"
                    />
                  </div>

                  <div className="rounded-2xl bg-white p-6 shadow-sm space-y-3">
                    <p className="text-xs font-bold tracking-widest text-slate-500">
                      VENDORHUB PACKAGE
                    </p>

                    {PACKS.map((p) => {
                      const selected = p.id === packId;
                      return (
                        <label
                          key={p.id}
                          className={
                            "flex cursor-pointer items-center justify-between rounded-xl border p-3 transition " +
                            (selected
                              ? "border-sunday-purple bg-blue-50 ring-2 ring-sunday-purple/20"
                              : "border-slate-200 hover:border-sunday-purple hover:bg-blue-50")
                          }
                        >
                          <span className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="vh-pack"
                              value={p.id}
                              checked={selected}
                              onChange={() => setPackId(p.id)}
                              className="h-4 w-4 accent-sunday-purple"
                            />
                            <span className="font-semibold">{p.label}</span>
                          </span>
                          <span className="font-bold text-sunday-purple">
                            {nzd(p.price)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT: Results */}
                <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 p-8 text-white shadow-xl">
                  <p className="text-xs font-bold tracking-widest text-white/75">
                    TOTAL POTENTIAL SAVINGS
                  </p>

                  <p
                    className={
                      "mt-4 text-5xl font-extrabold " +
                      (isClosing ? "" : "animate-vh-fade-in")
                    }
                    style={isClosing ? undefined : { animationDelay: "250ms" }}
                  >
                    {nzd(savings)}
                  </p>

                  <p className="mt-2 text-sm text-white/75">
                    With the {selectedPack.label}, compared with a {commissionPct}%
                    agent commission. You keep {Math.round(savingsPct)}% of what
                    an agent would charge.
                  </p>

                  <div className="mt-6 h-2 w-full rounded-full bg-white/20">
                    <div
                      className="h-2 rounded-full bg-sunday-peach transition-all duration-500"
                      style={{ width: savingsPct + "%" }}
                    />
                  </div>

                  <div className="mt-8 grid grid-cols-2 gap-4">
                    <div className="rounded-xl bg-white/10 p-4">
                      <p className="text-xs text-white/75">Traditional route</p>
                      <p className="mt-1 font-bold">{nzd(agentFee)}</p>
                    </div>

                    <div className="rounded-xl bg-white p-4 text-sunday-purple">
                      <p className="text-xs text-slate-600">
                        VendorHub ({selectedPack.label})
                      </p>
                      <p className="mt-1 font-bold">{nzd(vendorHubCost)}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem(
                        "vh_savings",
                        JSON.stringify({
                          salePrice,
                          commissionPct,
                          pack: selectedPack.id,
                          packPrice: vendorHubCost,
                          agentFee,
                          savings,
                        })
                      );
                      window.location.href = "/auth/sign-up";
                    }}
                    className="mt-8 w-full rounded-full bg-white px-6 py-4 text-center font-bold text-sunday-purple transition hover:-translate-y-0.5"
                  >
                    Claim your savings →
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
