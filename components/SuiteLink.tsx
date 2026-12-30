/*
 * Copyright © 2026 Ritwik Balo. All rights reserved.
 * https://github.com/ourbee
 */

"use client";

import { usePathname } from "next/navigation";

/**
 * The way back to the College Suite page. It stays off the pages students open
 * from a quiz link: there it would only lead them out of the quiz.
 */
export default function SuiteLink() {
  if (usePathname().startsWith("/q/")) return null;
  return (
    <p className="mb-3">
      <a
        href="https://ourbee.github.io/college-suite/"
        className="inline-block rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-blue-500 hover:text-blue-700"
      >
        ← Return to College Suite
      </a>
    </p>
  );
}
