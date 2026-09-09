/*
 * Copyright © 2026 Ritwik Balo. All rights reserved.
 * https://github.com/ourbee
 */

import { strict as assert } from "node:assert";
import { test } from "node:test";
import * as XLSX from "xlsx";
import { AI_PROMPT, CHECKLIST, COLUMN_GUIDE, COLUMN_ROW, MULTI_QUIZ, QUALITY_RULES, QUESTION_TYPES, templateBrief } from "../lib/aiprompt.ts";
import { parseWorkbookSheets } from "../lib/parsers.ts";

/*
 * The prompt a teacher copies and the brief inside the Excel template are built
 * from the same blocks. These check the splicing actually happened: a section
 * that silently failed to interpolate would leave a model working from half a
 * brief, which is not something the app could otherwise notice.
 */
test("the copied prompt carries every shared section", () => {
  for (const section of [CHECKLIST, QUESTION_TYPES, QUALITY_RULES, COLUMN_GUIDE, MULTI_QUIZ]) {
    assert.ok(AI_PROMPT.includes(section));
  }
  assert.ok(!AI_PROMPT.includes("${"), "a section failed to interpolate");
});

test("the template's brief carries the same sections", () => {
  const brief = templateBrief(true);
  for (const section of [CHECKLIST, QUESTION_TYPES, QUALITY_RULES, COLUMN_GUIDE, MULTI_QUIZ]) {
    assert.ok(brief.includes(section));
  }
  assert.ok(!brief.includes("${"));
});

test("the brief points at real tags when the teacher has some, and at the rules when not", () => {
  assert.ok(templateBrief(true).includes("character for character"));
  assert.ok(templateBrief(false).includes("no fixed vocabulary yet"));
});

test("the brief tells a model it may transcribe an existing paper rather than invent one", () => {
  const brief = templateBrief(false);
  assert.ok(/OCR/.test(brief));
  assert.ok(/TRANSCRIBE, not to invent/.test(brief));
});

/**
 * The brief rides inside the workbook, and a filled workbook comes back through
 * the same parser that reads one quiz per sheet. A brief that parsed as a quiz
 * would greet the teacher with a hundred nonsense questions, so it must be
 * invisible to the parser — which it is only because it has no Question column.
 */
test("the instructions sheet is not read back as a quiz", () => {
  const briefRows = templateBrief(true)
    .split("\n")
    .map((line) => ({ "Quizzine — instructions for you or your AI": line }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(briefRows), "Start here");
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      { Question: "Which word means 'everywhere'?", Type: "mcq", OptionA: "Rare", OptionB: "Ubiquitous", CorrectAnswer: "B" },
    ]),
    "Questions"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([{ Tag: "Period: Victorian", Notes: "" }]),
    "Tags"
  );

  const round = XLSX.read(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }), { type: "buffer" });
  const found = parseWorkbookSheets(
    round.SheetNames.map((name) => ({ name, rows: XLSX.utils.sheet_to_json<Record<string, unknown>>(round.Sheets[name]) }))
  );

  assert.equal(found.length, 1);
  assert.equal(found[0].sheet, "Questions");
  assert.equal(found[0].quiz.questions.length, 1);
});

/*
 * "30 questions, 3 quizzes" is the brief that used to come back as one sheet of
 * thirty. The worked example is the whole point of the block — a rule stated
 * abstractly is one a model may still read as decoration — so it is worth a
 * test that it survives an edit to the surrounding prose.
 */
test("both briefs work the split out on a real example", () => {
  for (const text of [AI_PROMPT, templateBrief(true), templateBrief(false)]) {
    assert.ok(/30 questions, 3 quizzes/.test(text));
    assert.ok(/THREE quizzes of TEN questions each/.test(text));
    assert.ok(/equally between the quizzes/.test(text));
    assert.ok(/ONE QUIZ PER SHEET/.test(text));
  }
});

test("the title rule names the shape and refuses the empty ones", () => {
  assert.ok(/Out of Business: Plot \(Quiz 1\)/.test(MULTI_QUIZ));
  assert.ok(/The Second Coming: Figures of Speech \(Quiz 2\)/.test(MULTI_QUIZ));
  // The failure being prevented, named so a model cannot land on it by accident.
  for (const bad of ["Quiz 1", "Sheet1", "Untitled", "Questions"]) {
    assert.ok(MULTI_QUIZ.includes(`"${bad}"`), `${bad} is not ruled out`);
  }
});

/**
 * The title has to travel in a COLUMN because a sheet name cannot hold one: 31
 * characters, and no colon. So the column must be documented in the header row
 * a model is told to reproduce, and it must actually be read back — including
 * when the sheet is called something the parser would otherwise take as the
 * title, and when it is called something generic that yields no title at all.
 */
test("QuizTitle is documented and beats the sheet name both ways round", () => {
  assert.ok(COLUMN_ROW.includes("QuizTitle"));
  assert.ok(COLUMN_GUIDE.includes("QuizTitle"));

  const rows = (title: string) => [
    { Question: "Who runs the shop?", Type: "mcq", OptionA: "Rama Rao", OptionB: "Margayya", CorrectAnswer: "A", QuizTitle: title },
    { Question: "What does he sell?", Type: "short" },
  ];
  const found = parseWorkbookSheets([
    { name: "Questions", rows: rows("R. K. Narayan's Out of Business: Plot (Quiz 1)") },
    { name: "Out of Business Q2", rows: rows("R. K. Narayan's Out of Business: Character (Quiz 2)") },
    { name: "Second Coming Q3", rows: [{ Question: "Name the metre.", Type: "short" }] },
  ]);

  assert.equal(found.length, 3);
  // A generic sheet name gives no title at all without the column.
  assert.equal(found[0].quiz.title, "R. K. Narayan's Out of Business: Plot (Quiz 1)");
  // A real sheet name is still only the fallback — the column wins.
  assert.equal(found[1].quiz.title, "R. K. Narayan's Out of Business: Character (Quiz 2)");
  assert.equal(found[2].quiz.title, "Second Coming Q3");
});
