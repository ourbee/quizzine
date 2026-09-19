/*
 * Copyright © 2026 Ritwik Balo. All rights reserved.
 * https://github.com/ourbee
 */

"use client";

/*
 * A class roll is the key every mark of the semester is filed under, so it has
 * to be typed once and typed right. Squeezed into half a row on a phone, the
 * field showed neither the whole of its "Class roll number" placeholder nor the
 * digits already in it — and a student who could not see 14 land typed it
 * again, and again, until the roll read 141414 and their marks went to a
 * stranger. So the field takes a full line wherever it appears, carries a
 * standing label instead of a placeholder that vanishes on the first keystroke,
 * prints what was typed large enough to read at arm's length, stops at six
 * digits, and says a repeated entry back to the student with one tap to mend it.
 */

const ROLL_MAX_DIGITS = 6;

/** "1414" is roll 14 typed twice — the sign of a field the student could not see. */
export function repeatedRollUnit(v: string): string | null {
  if (v.length < 4) return null;
  for (let len = 2; len <= v.length / 2; len++) {
    if (v.length % len) continue;
    const unit = v.slice(0, len);
    if (unit.repeat(v.length / len) === v) return unit;
  }
  return null;
}

export default function RollField({
  value,
  onChange,
  label = "Class roll number",
  colours,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  colours: { border: string; muted: string };
  autoFocus?: boolean;
}) {
  const repeated = repeatedRollUnit(value);
  return (
    <div>
      <label className="block text-sm font-medium" style={{ color: colours.muted }}>
        {label}
        <input
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, ROLL_MAX_DIGITS))}
          placeholder="e.g. 14"
          inputMode="numeric"
          pattern="[0-9]+"
          title="Digits only"
          maxLength={ROLL_MAX_DIGITS}
          required
          autoFocus={autoFocus}
          className="mt-1 w-full rounded-lg border px-4 py-2.5 bg-white text-slate-900 text-lg font-semibold tracking-[0.2em] focus:outline-none focus:ring-2"
          style={{ borderColor: colours.border }}
        />
      </label>
      {repeated && (
        <p className="mt-1 text-xs" style={{ color: colours.muted }}>
          That reads as roll <strong>{value}</strong>.{" "}
          <button type="button" onClick={() => onChange(repeated)} className="underline font-semibold">
            Did you mean {repeated}?
          </button>
        </p>
      )}
    </div>
  );
}
