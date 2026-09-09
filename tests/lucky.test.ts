/*
 * Copyright © 2026 Ritwik Balo. All rights reserved.
 * https://github.com/ourbee
 */

import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  dealsOwnQuestions,
  drawHand,
  drawUsage,
  LUCKY_MAX_PER_STUDENT,
  luckyProblems,
  luckyRegister,
  normalizeLuckyConfig,
} from "../lib/lucky.ts";
import type { Question, QuizSettings } from "../lib/types.ts";

const pool = (n: number): Question[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `q${i + 1}`,
    type: "short" as const,
    text: `Question ${i + 1}`,
    options: [],
    points: 5,
  }));

const qids = (n: number) => pool(n).map((qn) => qn.id);

/** Deal `students` hands in turn, each seeing what the ones before it drew. */
function runDraws(poolSize: number, students: number, perStudent = 1): string[][] {
  const ids = qids(poolSize);
  const hands: string[][] = [];
  for (let i = 0; i < students; i++) {
    hands.push(drawHand(ids, drawUsage(ids, hands), perStudent, `attempt-${i}`));
  }
  return hands;
}

test("a config is clamped into something a draw can honour", () => {
  assert.equal(normalizeLuckyConfig(undefined).perStudent, 1);
  assert.equal(normalizeLuckyConfig({}).perStudent, 1);
  assert.equal(normalizeLuckyConfig({ perStudent: 3 }).perStudent, 3);
  assert.equal(normalizeLuckyConfig({ perStudent: 0 }).perStudent, 1);
  assert.equal(normalizeLuckyConfig({ perStudent: -4 }).perStudent, 1);
  assert.equal(normalizeLuckyConfig({ perStudent: "2" }).perStudent, 2);
  assert.equal(normalizeLuckyConfig({ perStudent: 99 }).perStudent, LUCKY_MAX_PER_STUDENT);
  assert.equal(normalizeLuckyConfig({ perStudent: "many" }).perStudent, 1);
});

test("the shared machinery answers to either mode", () => {
  const base = {} as QuizSettings;
  assert.equal(dealsOwnQuestions(base), false);
  assert.equal(dealsOwnQuestions({ ...base, allotMode: true }), true);
  assert.equal(dealsOwnQuestions({ ...base, luckyMode: true }), true);
  assert.equal(dealsOwnQuestions(undefined), false);
});

/*
 * The whole promise of the draw: ten questions and ten students means ten
 * different questions, not a lottery that asks question 4 three times and
 * question 9 never. Plain Math.random() fails this on almost every run.
 */
test("the pool empties before any question comes round again", () => {
  const hands = runDraws(10, 10);
  const drawn = hands.flat();
  assert.equal(drawn.length, 10);
  assert.equal(new Set(drawn).size, 10, "a question was drawn twice while another waited");
});

test("more students than questions spreads the reuse evenly", () => {
  const hands = runDraws(10, 42);
  const usage = drawUsage(qids(10), hands);
  const counts = [...usage.values()].sort((a, b) => a - b);
  // 42 over 10 is four each and two spares: nobody may be asked six times.
  assert.equal(counts[0], 4);
  assert.equal(counts[counts.length - 1], 5);
  assert.equal(
    counts.reduce((a, b) => a + b, 0),
    42
  );
});

test("a hand of several never repeats a question to the same student", () => {
  for (const hand of runDraws(6, 12, 3)) {
    assert.equal(hand.length, 3);
    assert.equal(new Set(hand).size, 3);
  }
});

test("a hand is never longer than the pool", () => {
  const hand = drawHand(qids(2), drawUsage(qids(2), []), 5, "seed");
  assert.equal(hand.length, 2);
  assert.deepEqual(drawHand([], new Map(), 1, "seed"), []);
});

test("the draw does not spend the tally it was handed", () => {
  const ids = qids(4);
  const usage = drawUsage(ids, [["q1"]]);
  const before = [...usage.entries()];
  drawHand(ids, usage, 2, "seed");
  assert.deepEqual([...usage.entries()], before);
});

test("two draws with the same tally differ by their seed, not by chance", () => {
  const ids = qids(8);
  const usage = drawUsage(ids, []);
  assert.deepEqual(drawHand(ids, usage, 1, "same"), drawHand(ids, usage, 1, "same"));
});

/*
 * Counting only what is in the pool matters when a question has been deleted
 * since it was drawn: the hand still names it, and a tally that counted it
 * would report a pool that is fuller than it is.
 */
test("hands naming questions that have left the pool are not counted", () => {
  const usage = drawUsage(qids(3), [["q1"], ["q9"], ["q2", "gone"]]);
  assert.deepEqual([...usage.entries()], [
    ["q1", 1],
    ["q2", 1],
    ["q3", 0],
  ]);
});

test("a pool too small for the hand is refused before students arrive", () => {
  assert.deepEqual(luckyProblems({ perStudent: 1 }, pool(4)), []);
  assert.deepEqual(luckyProblems({ perStudent: 4 }, pool(4)), []);
  assert.match(luckyProblems({ perStudent: 1 }, [])[0], /needs questions in its pool/);
  assert.match(luckyProblems({ perStudent: 3 }, pool(2))[0], /pool holds only 2/);
});

test("the register says who is still holding a question they have not answered", () => {
  const draws = [
    { roll: "12", name: "Aditi Sen", semester: 3, qids: ["q1"], submitted: true, at: "2026-09-09T04:00:00.000Z" },
    { roll: "13", name: "Bikram Roy", semester: 3, qids: ["q2"], submitted: false, at: "2026-09-09T04:01:00.000Z" },
    { roll: "14", name: "Chandni Das", semester: 3, qids: ["q1"], submitted: true, at: "2026-09-09T04:02:00.000Z" },
  ];
  const reg = luckyRegister(pool(4), draws);
  assert.deepEqual(
    reg.tally.map((t) => t.drawn),
    [2, 1, 0, 0]
  );
  assert.equal(reg.undrawn, 2);
  assert.deepEqual(
    reg.outstanding.map((d) => d.roll),
    ["13"]
  );
});
