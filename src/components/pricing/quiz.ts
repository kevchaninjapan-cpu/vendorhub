// src/components/pricing/quiz.ts
// The "Help me choose a pack" quiz: questions, scoring and the reasons shown with the result.
// No React or page code in here, so the rules are easy to read and change.
//
// Each answer is worth 1 (Starter-style), 2 (Pro-style) or 3 (Elite-style) points.
//   4 to 6 points   -> Starter
//   7 to 9 points   -> Pro
//   10 to 12 points -> Elite
// Every answer maps to something the packs really include (see packs.ts).

import type { PackId } from "./packs";

export type QuizOption = {
  id: string;
  label: string;
  hint?: string;
  points: 1 | 2 | 3;
  /** One line shown under "Why this pack" when this answer is chosen */
  reason: string;
};

export type QuizQuestion = {
  id: string;
  title: string;
  help?: string;
  options: QuizOption[];
};

export const QUESTIONS: QuizQuestion[] = [
  {
    id: "who",
    title: "Who do you want to run your sale?",
    options: [
      { id: "me", label: "Me. I'll run it myself.", hint: "You want the tools and will do the work.", points: 1, reason: "You're happy to run the sale yourself." },
      { id: "together", label: "Me, with some help.", hint: "You'll lead, with extra support along the way.", points: 2, reason: "You want to lead the sale with some help." },
      { id: "them", label: "Mostly someone else.", hint: "You want most of it handled for you.", points: 3, reason: "You'd like most of the sale handled for you." },
    ],
  },
  {
    id: "time",
    title: "How much time can you spend on your sale each week?",
    help: "Think about replying to buyers, running viewings and keeping your listing up to date.",
    options: [
      { id: "lots", label: "5 hours or more", points: 1, reason: "You have plenty of time to give your sale." },
      { id: "some", label: "2 to 5 hours", points: 2, reason: "You have some time each week, but not a lot." },
      { id: "little", label: "Under 2 hours", points: 3, reason: "Your time is tight, so less admin matters." },
    ],
  },
  {
    id: "offers",
    title: "How do you feel about offers and the legal paperwork?",
    help: "Your own lawyer or conveyancer always finalises the sale. This is about how much help you want getting there.",
    options: [
      { id: "comfortable", label: "I'm comfortable handling them", points: 1, reason: "You're comfortable handling offers yourself." },
      { id: "guidance", label: "I'd like some guidance", points: 2, reason: "You'd like guidance with offers and paperwork." },
      { id: "help", label: "I'd like help with them", points: 3, reason: "You want help managing offers and handing over to your lawyer." },
    ],
  },
  {
    id: "reach",
    title: "How do you want to promote your home?",
    options: [
      { id: "basics", label: "The basics are enough", hint: "A great listing and your own property web page.", points: 1, reason: "A great listing and your own property page are enough to start." },
      { id: "wider", label: "I want it seen more widely", hint: "Designed marketing material and paid social media ads.", points: 2, reason: "You want your home seen more widely, with ads and designed marketing." },
      { id: "max", label: "As much exposure as possible", hint: "Everything, including advanced listing distribution.", points: 3, reason: "You want the most exposure you can get." },
    ],
  },
];

export type QuizAnswers = Record<string, string>;

export type QuizResult = {
  pack: PackId;
  score: number;
  /** One line per answer, in question order */
  reasons: string[];
  /** Set when the score is on the edge of two packs */
  closeCall: PackId | null;
};

export function isComplete(answers: QuizAnswers): boolean {
  return QUESTIONS.every((q) => q.options.some((o) => o.id === answers[q.id]));
}

export function packForScore(score: number): PackId {
  if (score <= 6) return "starter";
  if (score <= 9) return "pro";
  return "elite";
}

/** Returns null until every question has a valid answer. Unknown answers are ignored. */
export function recommend(answers: QuizAnswers): QuizResult | null {
  if (!isComplete(answers)) return null;
  let score = 0;
  const reasons: string[] = [];
  for (const q of QUESTIONS) {
    const o = q.options.find((x) => x.id === answers[q.id])!;
    score += o.points;
    reasons.push(o.reason);
  }
  const pack = packForScore(score);
  let closeCall: PackId | null = null;
  if (score === 6) closeCall = "pro";
  else if (score === 7) closeCall = "starter";
  else if (score === 9) closeCall = "elite";
  else if (score === 10) closeCall = "pro";
  return { pack, score, reasons, closeCall };
}
