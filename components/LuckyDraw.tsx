/*
 * Copyright © 2026 Ritwik Balo. All rights reserved.
 * https://github.com/ourbee
 */

"use client";

import { useEffect, useState } from "react";
import { LogoMark } from "@/components/Logo";
import type { Theme } from "@/lib/themes";

/**
 * The draw screen: a fan of face-down cards, one of which turns over to show
 * the question this student has drawn.
 *
 * The draw itself has already happened on the server by the time this renders —
 * it is decided the moment the roll number is accepted, so that a refused roll
 * fails on the form where it belongs rather than halfway through an animation,
 * and so that nobody can pull the handle twice. What is left here is the
 * turning over, which is not nothing: a question that simply appears is a
 * question the student had no part in, and the point of running a draw rather
 * than dealing a roster is that the class watches it happen.
 *
 * So the copy never claims the tapped card chose anything. It says: turn a card
 * over and see what you drew. That is exactly what it does.
 */

interface DrawnQuestion {
  id: string;
  text: string;
  points: number;
  graded: boolean;
  type: "mcq" | "multi" | "short" | "essay";
  wordLimit?: number;
}

/** How the cards sit before they are turned: a fan, not a grid. */
const TILTS = [-9, 5, -4, 8, -6, 3, -8, 6, -3, 9, -5, 4];

export default function LuckyDraw({
  theme,
  questions,
  poolSize,
  resumed,
  onStart,
}: {
  theme: Theme;
  /** The hand the server drew. Its length is what the student was promised. */
  questions: DrawnQuestion[];
  /** How many questions are in the pool, for the line above the cards. */
  poolSize?: number;
  /** They have been here before — this is the question they already hold. */
  resumed?: boolean;
  onStart: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [open, setOpen] = useState(false);

  // A student coming back to a question they drew earlier is shown it at once:
  // the ceremony belongs to the draw, and theirs is over.
  useEffect(() => {
    if (resumed) {
      setPicked(0);
      setOpen(true);
    }
  }, [resumed]);

  // The card finishes turning, then the question arrives under it.
  useEffect(() => {
    if (picked === null || open) return;
    const t = setTimeout(() => setOpen(true), 750);
    return () => clearTimeout(t);
  }, [picked, open]);

  const cards = Math.min(12, Math.max(5, poolSize ?? 8));
  const many = questions.length > 1;
  const noun = many ? "questions" : "question";

  return (
    <div className="rounded-2xl border p-6 shadow-sm" style={{ background: theme.card, borderColor: theme.border }}>
      <div className="flex items-center gap-2.5">
        <LogoMark size={22} />
        <h1 className="text-xl font-bold" style={{ color: theme.text }}>
          {resumed ? `Your ${noun} ${many ? "are" : "is"} waiting` : "The lucky draw"}
        </h1>
      </div>

      <p className="mt-2 text-sm leading-relaxed" style={{ color: theme.muted }}>
        {resumed ? (
          <>
            You have already drawn on this paper, so {many ? "these are the same questions" : "this is the same question"} as
            before. A draw happens once: it stays with your roll number whatever you do to this page.
          </>
        ) : (
          <>
            {poolSize ? `${poolSize} questions went into this draw. ` : ""}
            {many ? `${questions.length} of them have come to you. ` : "One of them has come to you. "}
            Turn a card over to see which — and once you have, {many ? "they are" : "it is"} yours: closing this
            page, losing the tab or coming back on another phone all bring you back to the same {noun}.
          </>
        )}
      </p>

      {picked === null ? (
        <>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5 sm:gap-3">
            {Array.from({ length: cards }, (_, i) => (
              <button
                key={i}
                onClick={() => setPicked(i)}
                aria-label={`Turn over card ${i + 1} of ${cards}`}
                className="qz-card group relative h-28 w-20 rounded-xl border-2 shadow-sm transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 sm:h-32 sm:w-24"
                style={
                  {
                    "--qz-tilt": `${TILTS[i % TILTS.length]}deg`,
                    animationDelay: `${(i % 5) * 0.22}s`,
                    background: theme.accent,
                    borderColor: theme.border,
                    color: theme.accentText,
                  } as React.CSSProperties
                }
              >
                <span className="absolute inset-1.5 rounded-lg border border-dashed opacity-40" style={{ borderColor: theme.accentText }} />
                <span className="relative flex h-full items-center justify-center text-lg font-bold opacity-70 group-hover:opacity-100">
                  ?
                </span>
              </button>
            ))}
          </div>
          <p className="mt-5 text-center text-sm font-semibold" style={{ color: theme.text }}>
            Tap any card.
          </p>
        </>
      ) : (
        <div className="mt-6">
          {/* The one card that was turned, alone, face up. */}
          <div className="flex justify-center">
            <div
              className={open ? "" : "qz-card-turn"}
              style={{ transform: open ? "rotateY(180deg) scale(1.12)" : undefined, transformStyle: "preserve-3d" }}
            >
              <div
                className="flex h-32 w-24 items-center justify-center rounded-xl border-2 shadow-md"
                style={{ background: theme.accentSoft, borderColor: theme.accent, transform: "rotateY(180deg)" }}
              >
                <LogoMark size={30} />
              </div>
            </div>
          </div>

          {open && (
            <div className="qz-reveal mt-6">
              <p className="text-center text-xs font-bold tracking-[0.18em] uppercase" style={{ color: theme.muted }}>
                {many ? `Your ${questions.length} questions` : "Your question"}
              </p>
              <ol className="mt-3 space-y-3">
                {questions.map((qn, i) => (
                  <li
                    key={qn.id}
                    className="rounded-xl border p-4"
                    style={{ borderColor: theme.border, background: theme.accentSoft }}
                  >
                    <p className="text-[15px] leading-relaxed font-semibold whitespace-pre-wrap" style={{ color: theme.text }}>
                      {many ? `${i + 1}. ` : ""}
                      {qn.text}
                    </p>
                    <p className="mt-1.5 text-xs" style={{ color: theme.muted }}>
                      {qn.graded ? `${qn.points} point${qn.points === 1 ? "" : "s"}` : "Not scored"}
                      {qn.type === "short" || qn.type === "essay"
                        ? ` · written answer${qn.wordLimit ? `, about ${qn.wordLimit} words` : ""}`
                        : qn.type === "multi"
                          ? " · tick all that apply"
                          : " · multiple choice"}
                    </p>
                  </li>
                ))}
              </ol>
              <button
                onClick={onStart}
                className="mt-6 w-full rounded-lg py-3 font-semibold"
                style={{ background: theme.accent, color: theme.accentText }}
              >
                Start answering →
              </button>
              <p className="mt-3 text-center text-xs" style={{ color: theme.muted }}>
                Your neighbour has drawn from the same pool and may well hold a different question.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
