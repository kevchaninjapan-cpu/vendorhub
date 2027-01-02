"use client";

// src/components/pricing/PackQuiz.tsx
// "Help me choose a pack": four short questions, then a recommended pack with
// the reasons, the price and a button that carries the choice into sign-up.
// Prices and features come from packs.ts, and the savings line uses the shared
// savings maths (./savings), so the numbers always match the calculator.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PACKS, nzd } from "./packs";
import { firstPayment } from "./firstPayment";
import { DEFAULT_MONTHS, DEFAULT_PRICE, estimateSavings } from "./savings";
import { QUESTIONS, recommend, type QuizAnswers } from "./quiz";

const MONTHS = DEFAULT_MONTHS;
const EXAMPLE_PRICE = DEFAULT_PRICE;

const btnPrimary =
  "inline-flex h-12 items-center justify-center rounded-full bg-sunday-purple px-7 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none";
const btnOutline =
  "inline-flex h-12 items-center justify-center rounded-full border border-slate-200 bg-white px-7 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple";

export default function PackQuiz() {
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [step, setStep] = useState(0); // 0..3 = questions, 4 = result
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  // Move focus to the new heading so keyboard and screen reader users land in the right place
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [step]);

  const total = QUESTIONS.length;
  const onResult = step >= total;
  const q = QUESTIONS[Math.min(step, total - 1)];
  const chosen = answers[q.id];
  const result = onResult ? recommend(answers) : null;

  function choose(optionId: string) {
    setAnswers((a) => ({ ...a, [q.id]: optionId }));
  }

  function restart() {
    setAnswers({});
    setStep(0);
  }

  /* ---------------- result ---------------- */
  if (onResult) {
    const pack = result ? PACKS.find((p) => p.id === result.pack) : undefined;
    if (!result || !pack) {
      // Shouldn't happen, but never leave someone on a blank screen
      return (
        <div className="rounded-[28px] bg-white p-8 text-center shadow-md">
          <p className="text-slate-700">Something went wrong. Please start again.</p>
          <button type="button" onClick={restart} className={btnPrimary + " mt-5"}>
            Start over
          </button>
        </div>
      );
    }
    const other = result.closeCall ? PACKS.find((p) => p.id === result.closeCall) : undefined;
    const keep = estimateSavings(EXAMPLE_PRICE, MONTHS).packs.find((r) => r.pack.id === pack.id)?.saving ?? 0;

    return (
      <div className="space-y-6" aria-live="polite">
        <div className="rounded-[28px] bg-sunday-purple p-6 text-white shadow-xl sm:p-10">
          <p className="text-xs font-bold tracking-widest text-white/80">{result.budgetConflict ? "NEEDS MATCH - ABOVE BUDGET" : "YOUR BEST FIT"}</p>
          <h2 ref={headingRef} tabIndex={-1} className="mt-2 text-3xl outline-none sm:text-4xl">
            The {pack.name} Pack
          </h2>
          <p className="mt-1 text-lg font-semibold text-white/90">{pack.tag}</p>
          <p className="mt-5">
            <span className="text-5xl font-extrabold tracking-tight">{nzd(pack.upfront)}</span>
            <span className="ml-2 inline-block whitespace-nowrap text-white/85">+ {nzd(pack.monthly)}/month while listed</span>
          </p>
          <p className="mt-3 max-w-xl text-white/90">{pack.summary}</p>
          {result.budgetConflict && <p role="status" className="mt-4 rounded-xl bg-white p-4 text-slate-900">Your stated budget is below the first payment for the tools or support you selected. Review your answers or compare packages before continuing.</p>}
            <p className="mt-3 text-sm">You manage your own sale. Optional services and advertising on other sites are extra and not included. Assistance is subject to availability.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/auth/sign-up?pack=${pack.id}`}
              className="inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-sm font-bold text-sunday-purple shadow-md transition hover:-translate-y-0.5"
            >
              Choose {pack.name}
            </Link>
            <Link
              href="/pricing#packs"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/40 px-7 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Compare all features
            </Link>
          </div>
          <p className="mt-5 text-xs text-white/75">All prices include GST. Your first payment is {nzd(firstPayment(pack))} (upfront fee plus first month), taken when you submit your listing. Nothing to pay until then.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-[28px] bg-white p-6 shadow-md sm:p-8" aria-labelledby="why-heading">
            <h3 id="why-heading" className="text-lg font-bold text-slate-900">
              Why this pack
            </h3>
            <ul className="mt-4 space-y-3">
              {result.reasons.map((r) => (
                <li key={r} className="flex gap-3 text-sm text-slate-700">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-sunday-purple"
                  >
                    {"\u2713"}
                  </span>
                  {r}
                </li>
              ))}
            </ul>
            {other ? (
              <p className="mt-5 rounded-2xl bg-sunday-butter px-4 py-3 text-sm text-slate-800">
                Optional alternative: {other.name} costs {nzd(firstPayment(other) - firstPayment(pack))} more initially and {nzd(other.monthly - pack.monthly)} more per month.{" "}
                <Link href={`/auth/sign-up?pack=${other.id}`} className="font-bold text-sunday-purple underline underline-offset-2">
                  Choose {other.name} instead
                </Link>
              </p>
            ) : null}
          </section>

          <section className="rounded-[28px] bg-white p-6 shadow-md sm:p-8" aria-labelledby="inc-heading">
            <h3 id="inc-heading" className="text-lg font-bold text-slate-900">
              What you get
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {pack.includesFrom ? <li className="font-bold text-slate-900">{pack.includesFrom}</li> : null}
              {pack.features.map((f) => (
                <li key={f} className="flex gap-2 text-slate-700">
                  <span aria-hidden="true" className="text-emerald-600">
                    {"\u2713"}
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            <p className="mt-5 rounded-2xl bg-sunday-mint px-4 py-3 text-sm text-slate-800">
              On a {nzd(EXAMPLE_PRICE)} sale, your estimated fee savings are <strong>{nzd(keep)}</strong> compared with
              an example of agent commission before GST (the pack for {MONTHS} months, including GST).{" "}
              <Link href="/pricing#savings" className="font-bold text-sunday-purple underline underline-offset-2">
                Try your own price
              </Link>
            </p>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={() => setStep(0)} className={btnOutline}>Review answers</button>
            <button type="button" onClick={restart} className={btnOutline}>
            Start over
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- questions ---------------- */
  return (
    <div className="rounded-[28px] bg-white p-6 shadow-md sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">
          QUESTION {step + 1} OF {total}
        </p>
        <div aria-hidden="true" className="flex gap-1.5">
          {QUESTIONS.map((x, i) => (
            <span key={x.id} className={"h-1.5 w-7 rounded-full " + (i <= step ? "bg-sunday-purple" : "bg-slate-200")} />
          ))}
        </div>
      </div>

      <fieldset className="mt-5">
        <legend className="sr-only">{q.title}</legend>
        <h2 ref={headingRef} tabIndex={-1} className="text-2xl outline-none sm:text-3xl">
          {q.title}
        </h2>
        {q.help ? <p className="mt-2 text-sm text-slate-600">{q.help}</p> : null}

        <div className="mt-6 space-y-3">
          {q.options.map((o) => (
            <label
              key={o.id}
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 has-[:checked]:border-sunday-purple has-[:checked]:bg-blue-50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sunday-purple/20"
            >
              <input
                type="radio"
                name={q.id}
                value={o.id}
                checked={chosen === o.id}
                onChange={() => choose(o.id)}
                className="mt-1 h-4 w-4 shrink-0 accent-sunday-purple"
              />
              <span>
                <span className="block font-bold text-slate-900">{o.label}</span>
                {o.hint ? <span className="mt-0.5 block text-sm text-slate-600">{o.hint}</span> : null}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-6">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className={btnOutline + " disabled:invisible"}
        >
          Back
        </button>
        <button type="button" onClick={() => setStep((s) => s + 1)} disabled={!chosen} className={btnPrimary}>
          {step === total - 1 ? "See my pack" : "Next"}
        </button>
      </div>
    </div>
  );
}
