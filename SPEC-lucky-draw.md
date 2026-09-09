# SPEC — The lucky draw (a pool, and a question drawn at the door)

Status: **built and shipped, 2026-09-09.**

A quiz mode where the teacher writes a **pool** of questions and each student
draws one (or a few) out of it when they arrive. Nobody is dealt anything in
advance and there is no roster. Internal flag: `luckyMode`, config
`settings.lucky`. Working name in the UI: **Lucky draw**.

---

## 1. How it differs from an allotted test

They are the same machine with a different hand on the lever, and that is
deliberate — the second mode cost a library, a component and about forty lines
of route, because everything downstream of "this student sat their own
questions" already existed for the first.

| | Allotted test | Lucky draw |
| --- | --- | --- |
| Who chooses | The teacher, at a desk, from a roster | The server, at the moment the student enters |
| Roster | Required; the quiz stays closed without one | None. Anybody with the link may draw |
| Semester | Fixed by the roster, shown as a chip | The student picks it, as in an ordinary quiz |
| Unknown roll | Politely refused | Draws like anyone else |
| Stored on | `quizzes.allotment` (a jsonb column) | `settings.lucky` — one integer, nothing private |
| Teacher's register | Roll → question, from the roster | Roll → question, from the attempts |
| Changing a hand | Yes, per row, in the editor | No. A draw is a draw |

What they share is `attempts.allotted`: **one student's hand, on their attempt
row**. `dealsOwnQuestions(settings)` in `lib/lucky.ts` is the predicate for that
shared machinery — the public route sending no questions, the submit route
scoring the hand rather than the bank, the result route releasing the hand
rather than the bank, the mark screen opening per student. Ask that rather than
naming a mode, or the third mode to deal a hand will have to find all these
sites again.

---

## 2. Design decisions (settled)

1. **The draw is server-side and happens when the roll is accepted, not when
   a card is tapped.** A refused roll then fails on the form where it belongs
   rather than halfway through an animation, and the handle cannot be pulled
   twice. The card screen is the turning over, and its copy never claims the
   tapped card chose anything — it says *turn a card over and see what you
   drew*, which is exactly what happens.
2. **One draw per roll + semester, for ever.** Before drawing, the start route
   looks for an attempt this roll already has on this quiz and returns that hand
   instead. This is what makes the tag stick through a cleared browser or a
   second phone, and it is stronger than the brief asked for: "survives a page
   reload" would have been satisfied by `localStorage`, which is satisfied by
   nothing at all the moment a student opens the link somewhere else. An
   unsubmitted attempt is **resumed**, not duplicated, so the clock cannot be
   restarted by walking out and coming back.
3. **Least-drawn first, not `Math.random()`.** Plain random over ten questions
   and forty students leaves one question unasked and another asked eight times.
   A teacher who wrote ten questions meant all ten to be answered, so the pool
   empties before any question comes round again. With more students than
   questions the reuse is spread as evenly as the arithmetic allows.
4. **No lock around the draw.** Two students arriving in the same instant read
   the same tally and can land on the same question. The cost is one question
   drawn twice where it need not have been; the cure would be a transaction
   around every student's arrival, and `lib/db.ts` has no transaction helper
   because nothing else has needed one. Written down here so the next person
   does not read it as a bug.
5. **The pool size is public; the pool is not.** `GET /api/public/[slug]`
   returns `lucky: { perStudent, poolSize }` and `questions: []`. Saying how
   many tickets are in the draw makes the draw legible; saying what they are
   would end it.
6. **`perStudent` is 1 by default, capped at 5.** A hand never repeats a
   question to the same student. More than a hand of questions stops being a
   draw and starts being a paper.
7. **Mutually exclusive with** `allotMode`, `mstMode`, `groupMode` and peer
   grading (a reviewer would meet a question they never drew). Compatible with
   `graded` / `survey` / `rubric` marking, `examMode`, timers, `closesAt`,
   `pasteGuard`, word limits. Shuffling is a no-op on a hand the server chose.
8. **It opens straight away.** Unlike an allotted test there is nothing to
   attach, so nothing to be closed until.
9. **Max score is per attempt** — the points of the questions actually drawn.
   Reports already handle that, because MST needed it first.

---

## 3. Data model

Nothing new. `settings.luckyMode` and `settings.lucky = { perStudent }` ride in
the settings column; the hand rides on `attempts.allotted`, the column allotted
tests added. That is the whole reason this was cheap.

---

## 4. Where the code is

- `lib/lucky.ts` — `normalizeLuckyConfig`, `dealsOwnQuestions`, `drawUsage`,
  `drawHand`, `luckyProblems`, `luckyRegister`. Tested in `tests/lucky.test.ts`,
  including that ten questions across ten students yields ten different ones.
- `app/api/attempts/start/route.ts` — the draw, and the resume that precedes it.
- `app/api/public/[slug]/route.ts` — the pool withheld, the count given.
- `app/api/quizzes/route.ts`, `app/api/quizzes/[id]/route.ts` — the exclusions,
  the pool-too-small guard, and the `draws` payload the register is built from.
- `components/LuckyDraw.tsx` + the `qz-*` keyframes in `app/globals.css` — the
  cards. Everything is switched off under `prefers-reduced-motion`; the drawn
  card still ends up face up.
- `app/q/[slug]/page.tsx` — a `"draw"` phase between intro and taking.
- `app/teacher/quiz/[id]/page.tsx` — the draw register, who is still holding a
  question, how often each question has come up, and an .xlsx of both.

---

## 5. What the teacher sees that no other mode can show

A student who has drawn but not submitted. Every other quiz can be read off its
submissions, because a student who has not submitted has left nothing behind. In
a draw they have: a question out of the pool, in their hand, not yet answered.
This is why `GET /api/quizzes/[id]` fetches in-progress attempts for a lucky
quiz and for nothing else.

---

## 6. Open

- **Peer review with the draw** is excluded rather than solved. It could work if
  reviewers were paired only with students who drew the same question, which the
  register already knows. Not built; nobody has asked.
- **A closed draw** — "no question twice, and the draw shuts when the pool runs
  out" — was considered and left out. It needs the lock decision 4 declines, and
  the spread policy already gives the fair-use behaviour a teacher actually
  wants.
- **Redrawing one student** (a question they have already seen elsewhere, a
  misprint) has no control. The teacher's remedy today is to delete the attempt.
