/*
 * Copyright © 2026 Ritwik Balo. All rights reserved.
 * https://github.com/ourbee
 */

// The lucky draw: a pool of questions, and a question drawn from it when a
// student arrives. Nobody is dealt anything in advance and there is no roster —
// the roll number is only what the draw is recorded against.
//
// It shares its plumbing with allotted tests (lib/allot.ts): both put ONE
// student's hand on their attempt row and send only that, so the pool never
// reaches a browser. What differs is when and by whom the hand is chosen — the
// teacher, at a desk, from a roster; or the server, at the moment a student
// enters. See SPEC-lucky-draw.md.

import { hashSeed, seededShuffle } from "./normalize.ts";
import type { Question, QuizSettings } from "./types";

/** More than a hand of questions stops being a draw and starts being a paper. */
export const LUCKY_MAX_PER_STUDENT = 5;

export interface LuckyConfig {
  /** How many questions one student draws. 1 unless the teacher says otherwise. */
  perStudent: number;
}

export function normalizeLuckyConfig(raw: unknown): LuckyConfig {
  const c = (raw ?? {}) as Partial<LuckyConfig>;
  const per = Math.floor(Number(c.perStudent));
  return { perStudent: Math.max(1, Math.min(Number.isFinite(per) ? per : 1, LUCKY_MAX_PER_STUDENT)) };
}

/**
 * True when the quiz hands each student their own questions rather than the
 * paper everyone else is sitting — an allotted test or a lucky draw.
 *
 * Everything downstream of the deal is the same for both: the public route
 * sends no questions, the hand rides on the attempt, and marking, the result
 * and the review all work on that hand rather than on the bank. Wherever that
 * shared machinery is the subject, ask this rather than naming one of the two
 * modes, or the next mode to deal a hand will have to find all these sites
 * again.
 */
export function dealsOwnQuestions(settings: QuizSettings | undefined | null): boolean {
  return !!settings?.allotMode || !!settings?.luckyMode;
}

/**
 * How many times each question in the pool has been drawn, counted over the
 * hands already dealt. Questions never drawn are present with a count of 0,
 * which is what makes them win the next draw.
 */
export function drawUsage(poolQids: string[], hands: (string[] | null | undefined)[]): Map<string, number> {
  const usage = new Map<string, number>(poolQids.map((id) => [id, 0]));
  for (const hand of hands) {
    for (const id of hand ?? []) {
      if (usage.has(id)) usage.set(id, (usage.get(id) ?? 0) + 1);
    }
  }
  return usage;
}

/**
 * Draw one student's hand: the least-drawn question first, ties broken by a
 * shuffle of the pool seeded on this draw.
 *
 * Least-drawn-first rather than plain random, because plain random over ten
 * questions and forty students leaves some question unasked and some asked
 * eight times — and a teacher who wrote ten questions meant all ten to be
 * answered. So the pool empties before it comes round again: with more students
 * than questions everyone in the first pass gets a different question, the
 * second pass starts over, and no question is ever two draws ahead of another.
 *
 * `usage` is not modified — the caller's tally stays the caller's.
 *
 * Two students drawing in the same instant read the same tally and can land on
 * the same question. That is a race this deliberately does not lock against:
 * the cost is one question drawn twice where it need not have been, and the
 * cure would be a transaction around every student's arrival.
 */
export function drawHand(
  poolQids: string[],
  usage: Map<string, number>,
  perStudent: number,
  seed: string
): string[] {
  if (!poolQids.length) return [];
  const per = Math.max(1, Math.min(Math.floor(perStudent) || 1, poolQids.length));
  const order = seededShuffle(poolQids, hashSeed(seed));
  const tally = new Map(usage);
  const hand: string[] = [];
  for (let i = 0; i < per; i++) {
    let pick = "";
    let fewest = Infinity;
    for (const id of order) {
      if (hand.includes(id)) continue;
      const n = tally.get(id) ?? 0;
      if (n < fewest) {
        fewest = n;
        pick = id;
      }
    }
    if (!pick) break;
    hand.push(pick);
    tally.set(pick, fewest + 1);
  }
  return hand;
}

/**
 * Why this quiz cannot run as a lucky draw. Empty means it can.
 *
 * A draw with fewer questions than a student draws is the one that has to be
 * caught before students arrive: it deals a short hand silently, and the first
 * anyone knows of it is a paper with one question where two were promised.
 */
export function luckyProblems(config: LuckyConfig, questions: Question[]): string[] {
  const problems: string[] = [];
  if (!questions.length) {
    problems.push("A lucky draw needs questions in its pool — add some before opening the quiz.");
    return problems;
  }
  if (questions.length < config.perStudent) {
    problems.push(
      `Each student draws ${config.perStudent} questions, but the pool holds only ${questions.length}. ` +
        `Add questions, or lower how many each student draws.`
    );
  }
  return problems;
}

export interface DrawnHand {
  /** Normalized roll, as stored on the attempt. */
  roll: string;
  name: string;
  semester: number;
  qids: string[];
  submitted: boolean;
  /** ISO instant the draw happened, i.e. when the attempt started. */
  at: string;
}

export interface LuckyRegister {
  /** One row per student who has drawn, newest draw last. */
  draws: DrawnHand[];
  /** Per question: how many students hold it. Same order as the pool. */
  tally: { qn: Question; drawn: number }[];
  /** Questions nobody has drawn yet. */
  undrawn: number;
  /** Students who drew but have not submitted. */
  outstanding: DrawnHand[];
}

/**
 * What the teacher needs to see on the quiz page: who drew what, who is still
 * holding a question they have not answered, and which questions have come up.
 *
 * A drawn-but-unsubmitted row is the one thing this register knows that no
 * other mode's does — a lucky draw has no roster, so a student who has entered
 * is the only evidence that they exist.
 */
export function luckyRegister(questions: Question[], draws: DrawnHand[]): LuckyRegister {
  const usage = drawUsage(
    questions.map((qn) => qn.id),
    draws.map((d) => d.qids)
  );
  const tally = questions.map((qn) => ({ qn, drawn: usage.get(qn.id) ?? 0 }));
  return {
    draws,
    tally,
    undrawn: tally.filter((t) => t.drawn === 0).length,
    outstanding: draws.filter((d) => !d.submitted),
  };
}
