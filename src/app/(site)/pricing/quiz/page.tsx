// src/app/(site)/pricing/quiz/page.tsx
import type { Metadata } from "next";
import PackQuiz from "@/components/pricing/PackQuiz";

export const metadata: Metadata = {
  title: "Help me choose a pack | VendorHub",
  description: "Answer five quick questions and we'll suggest the VendorHub pack that fits how you want to sell.",
};

export default function PackQuizPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 sm:py-20">
      <div className="text-center">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">HELP ME CHOOSE</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">Which pack is right for you?</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
          Five quick questions about how you want to sell. It takes about a minute, and there&apos;s nothing to sign up
          for.
        </p>
      </div>
      <div className="mt-10">
        <PackQuiz />
      </div>
    </main>
  );
}
