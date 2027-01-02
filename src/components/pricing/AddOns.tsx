// src/components/pricing/AddOns.tsx
// "Add-ons" section of the pricing page.
// Four larger cards, each with a small mock-up of the service. Plain markup (plus one photo),
// so there are no extra image files and it stays sharp on every screen.
import Image from "next/image";
import Link from "next/link";
import { addOnVisible } from "@/lib/brand/addons";

const tiny = "text-xs font-bold tracking-widest text-slate-500";
const mini = "w-full max-w-[17rem] rounded-2xl bg-white p-4 shadow-xl";

type AddOn = {
  id: string;
  name: string;
  desc: string;
  panel: string; // soft background behind the mock-up
  iconTone: string;
  icon: React.ReactNode;
  visual: React.ReactNode;
};

const ADD_ONS: AddOn[] = [
  {
    id: "listing",
    name: "Listing concierge",
    desc: "Request listing preparation assistance; scope and price confirmed separately.",
    panel: "bg-blue-50",
    iconTone: "bg-blue-50 text-sunday-purple",
    icon: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4h6v3H9z" />
        <path d="m9 14 2 2 4-4" />
      </>
    ),
    visual: <ListingVisual />,
  },
  {
    id: "social",
    name: "Social media advertising concierge",
    desc: "Request advertising assistance; service fee and ad spend quoted separately.",
    panel: "bg-sunday-peach-soft",
    iconTone: "bg-sunday-peach-soft text-orange-600",
    icon: (
      <>
        <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" />
        <path d="M15 9a4 4 0 0 1 0 6" />
        <path d="M18 6.5a8 8 0 0 1 0 11" />
      </>
    ),
    visual: <AdVisual />,
  },
  {
    id: "photos",
    name: "Professional photo bundle",
    desc: "Request professional photography, subject to availability and quote.",
    panel: "bg-sunday-mint",
    iconTone: "bg-sunday-mint text-emerald-700",
    icon: (
      <>
        <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
        <circle cx="12" cy="13" r="3.5" />
      </>
    ),
    visual: <PhotoVisual />,
  },
  {
    id: "hosting",
    name: "Open home hosting",
    desc: "Not currently available.",
    panel: "bg-sunday-butter",
    iconTone: "bg-sunday-butter text-amber-700",
    icon: (
      <>
        <path d="M3 11 12 4l9 7" />
        <path d="M5 10v10h14V10" />
        <path d="M10 20v-6h4v6" />
      </>
    ),
    visual: <HostVisual />,
  },
];

export default function AddOns() {
  return (
    <section className="mt-28">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">ADD-ONS</p>
        <h2 className="mt-3 text-3xl sm:text-4xl">Extra help when you need it</h2>
        <p className="mt-3 text-lg text-slate-600">Optional services are priced and confirmed before you pay. Advertising spend, legal fees and third-party fees are extra and not included.</p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
        {ADD_ONS.filter((a) => addOnVisible(a.id)).map((a) => (
          <article
            key={a.id}
            className="flex min-w-0 flex-col rounded-[28px] bg-white p-3 shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg"
          >
            {/* Decorative mock-up. The text below already says what it is, so screen readers skip it. */}
            <div
              aria-hidden="true"
              className={"flex min-h-[19rem] items-center justify-center overflow-hidden rounded-[20px] px-4 py-8 sm:px-5 " + a.panel}
            >
              {a.id === "hosting" ? <span>Not available</span> : a.visual}
            </div>

            <div className="flex items-start gap-4 px-4 pb-4 pt-5">
              <span
                aria-hidden="true"
                className={"flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl " + a.iconTone}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {a.icon}
                </svg>
              </span>
              <div>
                <h3 className="text-lg font-bold">{a.name}</h3>
                <p className="mt-1 text-slate-600">{a.desc}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-10 text-center text-slate-600">
        Not sure what you need?{" "}
        <Link
          href="/contact"
          className="font-bold text-sunday-purple underline underline-offset-2 transition-colors hover:text-blue-700"
        >
          Talk to us
        </Link>
      </p>
    </section>
  );
}

/* ---------- Listing concierge: a checklist being ticked off ---------- */
function ListingVisual() {
  const done = ["Description written", "Photos arranged", "Documents attached"];
  return (
    <div className={mini}>
      <div className="flex items-center justify-between">
        <p className="font-bold text-slate-900">Your listing</p>
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-sunday-purple">Example</span>
      </div>

      <ul className="mt-3 space-y-2">
        {done.map((d) => (
          <li key={d} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2 text-sm">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sunday-purple text-xs font-bold text-white">
              ✓
            </span>
            <span className="font-semibold text-slate-800">{d}</span>
          </li>
        ))}
      </ul>

      <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">Example checklist</p>
    </div>
  );
}

/* ---------- Social media advertising: an ad preview ---------- */
function AdVisual() {
  return (
    <div className={mini + " p-3"}>
      <div className="flex items-center gap-2 px-1 pb-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sunday-purple text-xs font-extrabold text-white">
          V
        </span>
        <div className="leading-tight">
          <p className="text-xs font-bold text-slate-900">VendorHub</p>
          <p className="text-[11px] text-slate-500">Sponsored</p>
        </div>
      </div>

      <div className="relative h-24 overflow-hidden rounded-xl bg-slate-100">
        <Image src="/images/hero-home.jpg" alt="" fill sizes="17rem" className="object-cover" />
      </div>

      <div className="flex items-center justify-between gap-2 px-1 pt-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">22 Kauri Street</p>
          <p className="truncate text-xs text-slate-500">Grey Lynn · Open home Sat</p>
        </div>
        <span className="shrink-0 rounded-full bg-sunday-purple px-3 py-1.5 text-xs font-bold text-white">View</span>
      </div>

      <div className="mt-2.5 flex gap-1.5 px-1">
        {["Facebook", "Instagram"].map((c) => (
          <span key={c} className="rounded-full bg-sunday-peach-soft px-2 py-0.5 text-[11px] font-bold text-slate-700">
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Professional photo bundle: a photo gallery ---------- */
function PhotoVisual() {
  return (
    <div className={mini + " p-3"}>
      <div className="grid h-36 grid-cols-3 grid-rows-2 gap-1.5">
        <div className="relative col-span-2 row-span-2 overflow-hidden rounded-xl bg-slate-100">
          <Image src="/images/hero-home.jpg" alt="" fill sizes="12rem" className="object-cover" />
          <span className="absolute left-2 top-2 rounded-full bg-sunday-peach px-2 py-0.5 text-[11px] font-bold text-sunday-ink shadow">
            ★ Cover
          </span>
        </div>
        <div className="relative overflow-hidden rounded-xl bg-slate-100">
          <Image
            src="/images/hero-home.jpg"
            alt=""
            fill
            sizes="6rem"
            className="origin-top-left scale-[2] object-cover"
          />
        </div>
        <div className="relative overflow-hidden rounded-xl bg-slate-100">
          <Image
            src="/images/hero-home.jpg"
            alt=""
            fill
            sizes="6rem"
            className="origin-bottom-right scale-[2] object-cover"
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between px-1">
        <p className={tiny}>PHOTO BUNDLE</p>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">Edited</span>
      </div>
    </div>
  );
}

/* ---------- Open home hosting: a hosted open home ---------- */
function HostVisual() {
  const guests = [
    { i: "AT", tone: "bg-blue-50 text-sunday-purple" },
    { i: "DM", tone: "bg-sunday-peach-soft text-slate-800" },
    { i: "SP", tone: "bg-sunday-mint text-emerald-800" },
  ];
  return (
    <div className={mini}>
      <div className="flex items-start justify-between">
        <div>
          <p className={tiny}>OPEN HOME</p>
          <p className="mt-0.5 text-lg font-extrabold text-slate-900">Sat 11:00 am</p>
          <p className="text-xs text-slate-500">22 Kauri Street, Grey Lynn</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">Hosted</span>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sunday-purple text-xs font-extrabold text-white">
          VH
        </span>
        <div className="leading-tight">
          <p className="text-sm font-bold text-slate-900">Your VendorHub host</p>
          <p className="text-xs text-slate-500">Welcomes every visitor</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex -space-x-1.5">
          {guests.map((g) => (
            <span
              key={g.i}
              className={
                "flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-extrabold ring-2 ring-white " +
                g.tone
              }
            >
              {g.i}
            </span>
          ))}
        </div>
        <p className="text-xs font-bold text-slate-700">3 visitors checked in</p>
      </div>
    </div>
  );
}
