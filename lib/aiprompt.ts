/*
 * Copyright © 2026 Ritwik Balo. All rights reserved.
 * https://github.com/ourbee
 */

import { TAG_PRESETS, difficultyLabel, findPreset, type TagPreset } from "./tags.ts";

/*
 * The parts of the brief that must read identically wherever a model meets
 * them — in the prompt a teacher copies, and in the "Start here" sheet inside
 * the Excel template. They are defined once here and spliced into both, so a
 * rule tightened in one place cannot go on being wrong in the other.
 */

/** What to ask the teacher about before writing a single question. */
export const CHECKLIST = `1. Topic or source. What exactly is the quiz on? If I attached material, is it the only source, or may you use general knowledge too? If I named a broad subject, which sub-topics should it cover?
2. Number of questions. Ask if I have not given a number.
3. Question types. mcq only? A mix? Any typed answers (short/essay)? This is the one teachers most often forget — ask unless I have said.
4. How answers are marked. A scored quiz, an unscored survey or opinion poll, work I intend to have peer reviewed, or written answers I will mark against a rubric? Ask if my brief could mean more than one of these.
5. Student level. Which class, year or semester, and roughly what difficulty?
6. Coverage and balance, when it matters. How to split the questions across topics, or how many of each type.
7. Tagging. Which dimensions should each question be tagged under (period, genre, author, skill, unit, and so on), and should every question carry a difficulty? Ask if I have not said, unless the TAGGING section below already names a fixed list.
8. Anything else genuinely ambiguous in what I wrote — an unclear instruction, a contradiction, a term that could mean two things.`;

/** The Type column's vocabulary. */
export const QUESTION_TYPES = `- "mcq" — one correct answer, auto-graded.
- "multi" — SEVERAL correct answers, auto-graded; the student ticks all that apply. Put every correct letter in CorrectAnswer, comma-separated: A,C
- "short" / "essay" — typed answers I mark myself later, against a rubric. Skip options and CorrectAnswer. For EVERY one of these you must give:
  * ModelAnswer — a full answer of the quality that would earn top marks at the level I named. Write it as an answer, not as instructions to the student: it is what I mark against and what students read afterwards.
  * WordLimit — a sensible length for the answer, as a whole number of words (e.g. 150). "short" is usually 40-120 words, "essay" usually 200-500. Judge it from what the question actually asks for.
- "poll" — a choice question with NO correct answer (opinion, preference, self-report). Give the options; leave CorrectAnswer empty. Never invent a "right" opinion.
- "open" — a typed question with NO correct answer (reflection, comment, work to be peer-reviewed). Leave options and CorrectAnswer empty.
Use "poll" and "open" for anything I describe as a survey, opinion poll, reflection, feedback form, or peer-review task. If I ask for a survey, EVERY question must be "poll" or "open" and no CorrectAnswer may appear anywhere.`;

/** What separates a usable question from a plausible-looking one. */
export const QUALITY_RULES = `1. Every "mcq" must have exactly one defensible correct answer; every "multi" must have at least two correct answers and at least one wrong one. "poll" and "open" questions have no correct answer at all — do not supply one.
2. Provide feedback for EVERY option (A, B, C and D) on graded questions — for correct options explain why they are right; for each wrong option explain the specific misunderstanding that makes it wrong. Poll options need no feedback.
3. Feedback must be SELF-CONTAINED and ANONYMISED: never mention the source material, attachment, book, passage, study guide, website, or page numbers. Write "The novel was published in 1967", never "The source/LitChart/passage says 1967". The one exception is material you put in the Passage column: the student can see that, so questions and feedback may refer to it ("in the extract above").
4. Never refer to options by letter or position in any feedback or question text ("option C", "the third option", "both A and B") — options are shuffled for every student, so letters are meaningless to them. Refer to the option's content instead.
5. No "All of the above", "None of the above", or negative/meta options. If you want several answers to count, use type "multi" instead.
6. Distractors must be plausible; keep all options similar in length and grammatical form.
7. Balance the answer key roughly evenly across A–D.
8. If I attached source material, base every question strictly on it and do not invent facts — but write questions and feedback so they stand alone without it.
9. MediaURL is optional: a public image, audio file, or YouTube link relevant to the question.
10. Passage is optional material the student reads BEFORE answering — a poem, an extract, a paragraph of theory, or a sample response to imitate. PassageTitle heads it ("Sample response", "Read this first", "The passage"). Leave both empty unless I ask for material or my source material only makes sense if quoted to the student. To put ONE passage in front of SEVERAL questions, repeat the identical Passage and PassageTitle text on every one of those rows, keeping them next to each other — the app shows repeated material once, above the whole run. Do not paraphrase it differently on each row or it will be shown again each time.`;

/**
 * How a brief that names two numbers ("30 questions, 3 quizzes") turns into a
 * workbook, and what each quiz is called.
 *
 * Both numbers exist in the teacher's head; only one of them survives the trip
 * through a model unless it is told what the other one means. Left to itself a
 * model reads "3 quizzes" as decoration and returns a single sheet of thirty —
 * which the app then builds as one quiz, because one sheet is one quiz. The
 * title rule is here for the same reason: a workbook of sheets called "Quiz 1"
 * becomes a dashboard of quizzes called "Quiz 1", and nothing in the app can
 * recover what they were about.
 */
export const MULTI_QUIZ = `1. Two numbers mean a SPLIT, not a total to repeat. "Make 30 questions, 3 quizzes" is THREE quizzes of TEN questions each, in ONE workbook — never one sheet of thirty, and never three separate files.
2. Divide the questions equally between the quizzes unless I have said otherwise. Where the number does not divide evenly, give the spare question(s) to the earlier quizzes and say in one line how you split them.
3. If I name a number of quizzes but no total, ask in step 1 how many questions each should hold. If I name a total but no number of quizzes, it is one quiz.
4. ONE QUIZ PER SHEET, with the same header row on every sheet. The app builds one quiz per sheet, so two quizzes on one sheet arrive as one muddled quiz, and one quiz spread over two sheets arrives as two half quizzes.
5. EVERY QUIZ NEEDS A REAL TITLE — one that names the text or the topic it covers, so I can tell my quizzes apart in a list months from now. Write it as: the text or topic, then a colon and the aspect covered, then the quiz number in brackets.
   - R. K. Narayan's Out of Business: Plot (Quiz 1)
   - Yeats' The Second Coming: Figures of Speech (Quiz 2)
   Where the quizzes are not divided by aspect, the text or topic and the number is enough — "Postcolonial theory (Quiz 3)". Where there is only one quiz, drop the bracketed number. Never leave a quiz called "Quiz 1", "Sheet1", "Untitled" or "Questions".
6. Put that full title in the QuizTitle column, on the FIRST row of each sheet, and leave it empty on the rows below. The sheet name cannot carry it: a spreadsheet allows only 31 characters in a sheet name and forbids the characters : \\ / ? * [ ]. Name the sheet a short form the tabs can show — "Out of Business Q1" — and let QuizTitle hold the real one. If I asked for CSV rather than a workbook, give one CSV per quiz, each with its own QuizTitle column filled in on the first row.`;

/** The spreadsheet's columns, one line each. */
export const COLUMN_GUIDE = `- Question — the question text. Required. A row with no Question is ignored.
- Type — one of the types listed above. Leave blank and it is treated as "mcq".
- OptionA..OptionD — the choices, for "mcq", "multi" and "poll" only. Leave empty for typed answers. (OptionE and OptionF also work if you need more than four.)
- CorrectAnswer — LETTERS ONLY: one letter for "mcq" ("B"), several comma-separated for "multi" ("A,C"), and EMPTY for "poll", "open", "short" and "essay". Never write the option's text here.
- FeedbackA..FeedbackD — what each option teaches, on graded choice questions.
- Points — a positive number. Blank means 1. Leave blank on "poll" and "open", which are never scored.
- Tags — "Dimension: Value" pairs separated by semicolons. See TAGGING below.
- Difficulty — a whole number 1 to 5.
- MediaURL — optional public image, audio or YouTube link.
- Passage / PassageTitle — optional material the student reads before answering; see rule 10 below.
- ModelAnswer — required on "short" and "essay", empty everywhere else. (On a choice question this column is the same field as general feedback for a correct answer, so leave it empty and use FeedbackA..D instead.)
- WordLimit — a whole number of words, on "short" and "essay" only. Empty elsewhere.
- QuizTitle — the title of the quiz this sheet holds, on the FIRST row only. See SEVERAL QUIZZES below for how to write one. Leave it empty on every other row.
- QuizDescription — optional, first row only: a line or two shown to students before they start.`;

/** The header row itself, in the one order the parser expects. */
export const COLUMN_ROW = `Question | Type | OptionA | OptionB | OptionC | OptionD | CorrectAnswer | FeedbackA | FeedbackB | FeedbackC | FeedbackD | Points | Tags | Difficulty | MediaURL | Passage | PassageTitle | ModelAnswer | WordLimit | QuizTitle | QuizDescription`;

export const AI_PROMPT = `You are helping me, a teacher, build a quiz file for the Quizzine app. This happens in TWO steps. Do not skip step 1.

STEP 1 — READ MY BRIEF, THEN ASK ME ABOUT ANYTHING UNCLEAR.
Before you write a single question, check my brief against the CHECKLIST below. If anything needed to build the quiz properly is missing, vague or ambiguous, ASK ME — do not guess and do not quietly pick something.

How to ask:
- Put every question you have in ONE numbered list, in one reply. Never dribble them out one at a time.
- Offer a suggested answer for each, so I can reply just "1b, 2 yes, 3 mix".
- Then STOP and wait. Do not write any questions, a sample, a preview, or a partial file while you are waiting.
- Ask only about things I have genuinely left open. Never re-ask something I have already told you, and never ask about anything under DEFAULTS below.
- If nothing is unclear, say so in one line and go straight to step 2.

CHECKLIST — ask whenever I have not made these clear:
${CHECKLIST}

If I say "you decide", "use your judgement", "no questions", or "just produce it", skip the questions entirely and go to step 2 using sensible choices and the defaults.

STEP 2 — PRODUCE THE COMPLETE FILE.
Once I have answered, produce the COMPLETE quiz in ONE reply, in the output format below. I will review it myself; if I ask for changes, return the corrected COMPLETE file again in the same format — never a fragment.

DEFAULTS — apply these silently, never ask about them:
- Output format: FORMAT A, an Excel/CSV table. Only use another format if I explicitly name one.
- Points per question: 1
- Options per choice question: four
- Number of quizzes: 1 — unless my brief names a number, in which case see SEVERAL QUIZZES IN ONE FILE below
- Language: British English

MY BRIEF (anything I leave blank or vague is something to ask about in step 1):
- Topic / syllabus area: [TOPIC — or write "use the attached file/text as the only source" and attach your material]
- Number of questions: [N]
- Student level: [e.g. Semester 3 undergraduate]
- Question types to use: [mcq only / mix of mcq, multi, short, essay / poll and open only, for a survey]
- Scored, survey or peer reviewed: [scored unless I say otherwise]
- Points per question: [leave blank for 1]
- Language/style: [leave blank for British English]
- Tag vocabulary: [leave blank to use the list below, or name your own dimensions]
- Difficulty spread: [leave blank for an even spread across 1-5]
- Output format: [leave blank for Excel/CSV. Otherwise: B = JSON, C = plain-text blocks, D = Google Apps Script quiz builder]
- Number of quizzes: [leave blank for 1 — or e.g. "3 quizzes" or "5 quizzes, one per theme". Read SEVERAL QUIZZES IN ONE FILE below before you split anything.]

QUESTION TYPES:
${QUESTION_TYPES}

QUALITY RULES (mandatory):
${QUALITY_RULES}

TAGGING (this is what makes the strengths-and-weaknesses report work — do not skip it):

Every question needs a Tags value and a Difficulty value.

Tags say what the question is TESTING, written as "Dimension: Value" and separated by semicolons:
Period: Victorian; Genre: Poetry; Author: Tennyson; Skill: Close reading

A tag value may never contain a comma — a comma separates tags, so "Narayan, R. K." becomes two broken tags.

Rules for tagging:
1. Give each question 2 to 5 tags. One tag per dimension. Never invent a tag for something the question does not actually test.
2. Use EXACTLY the dimension names and values listed under MY TAG VOCABULARY below, spelled exactly as written there — same capitalisation, same spacing, same punctuation. Consistency matters more than precision: "Victorian" and "Victorian Age" as two spellings of one period split my report into two half-empty buckets and make both useless.
3. Values are SENTENCE CASE: a capital on the first word and on proper nouns, nothing else. Write "Unit 8 Literary criticism", not "Unit 8 Literary Criticism"; "Skill: Close reading", not "Skill: Close Reading". Do not "tidy" a value in my list into title case — that is the single commonest way you will break rule 2.
4. Never reword a value in my list. No parentheses where I have none, no hyphens I have not written, no shortening: "Unit 9 Literary theory post World War II" is that string, not "Unit 9 Literary Theory (Post World War II)".
5. Where a dimension is marked "open" (Author, Text), any value is fine, but use the standard form of the name and the same form every time:
   - Authors: initials spaced, each with a full stop — "I. A. Richards", "D. H. Lawrence", "R. K. Narayan". Not "I.A. Richards". Never expand initials to forenames ("Tennyson", not "Lord Alfred Tennyson"), and never invert to "Surname, Forename" — a comma inside a tag splits it in two.
   - Texts: the title as printed, keeping its own capitalisation and apostrophes — "Tess of the d'Urbervilles".
   - Include a middle initial only where the name is normally cited with one: it is "Edward Said", not "Edward W. Said".
6. If a question genuinely does not fit a dimension, leave that dimension out rather than forcing it.
7. Tag what the question TESTS, not what it mentions in passing. A question that quotes Tennyson to ask about metre is Skill: Close reading and Genre: Poetry, not Author: Tennyson.

Difficulty is a whole number from 1 to 5: 1 very easy, 2 easy, 3 medium, 4 difficult, 5 very difficult. Judge it against the level I named, not against the general population. Spread the difficulties deliberately rather than marking everything 3 — if I have asked for an adaptive paper I need a usable number of questions at EVERY level, so aim for a roughly even spread across 1 to 5 unless I have said otherwise.

SEVERAL QUIZZES IN ONE FILE (and what to call each one):

${MULTI_QUIZ}

OUTPUT FORMATS:

FORMAT A — Excel/CSV. THIS IS THE DEFAULT: use it unless I have explicitly named another format. A table with EXACTLY these columns, one row per question:
${COLUMN_ROW}

Every column, so you never need me to send you the template file:
${COLUMN_GUIDE}

(Give me a downloadable .xlsx file if you can produce one — that is what I want by default. If you cannot, give me a CSV code block I can paste into a spreadsheet instead. Include every column above, in that order, even where the cells are empty. For several quizzes, put each quiz on its own sheet, fill in QuizTitle on that sheet's first row, and name the sheet a short form of the title — the app builds one quiz per sheet.)

FORMAT B — JSON: a single code block:
{
  "title": "...",
  "description": "...",
  "questions": [
    {
      "question": "...",
      "type": "mcq",
      "options": [
        {"key": "A", "text": "...", "feedback": "..."},
        {"key": "B", "text": "...", "feedback": "..."},
        {"key": "C", "text": "...", "feedback": "..."},
        {"key": "D", "text": "...", "feedback": "..."}
      ],
      "correct": "B",
      "points": 1,
      "modelAnswer": "",
      "wordLimit": null,
      "tags": ["Period: Victorian", "Genre: Poetry", "Author: Tennyson"],
      "difficulty": 3,
      "media": "",
      "passage": "",
      "passageTitle": ""
    }
  ]
}
(For "multi", write "correct": ["A", "C"]. For "poll" and "open", omit "correct" and "points" entirely. On "short" and "essay", fill in "modelAnswer" and "wordLimit" and omit "options" and "correct".)

FORMAT C — Plain text blocks:
Title: ...
Description: ...

Q: question text
Type: mcq
A: option text
B: option text
C: option text
D: option text
FA: feedback for A
FB: feedback for B
FC: feedback for C
FD: feedback for D
Correct: B
Points: 1
ModelAnswer: (required on short/essay — the answer that would earn top marks)
WordLimit: (required on short/essay — a whole number of words)
Tags: Period: Victorian; Genre: Poetry; Author: Tennyson
Difficulty: 3
Media: (optional URL)
Passage: (optional material to read first — repeat it verbatim on each question it covers)
PassageTitle: (optional heading for that material)

(For "multi" write Correct: A,C — for "poll" and "open" leave the Correct line out altogether.)

FORMAT D — Google Apps Script: a .gs / .js file that builds the quiz as a Google Form, i.e. FormApp.create(title).setDescription(...), form.addMultipleChoiceItem() with setTitle/setPoints/setChoices(createChoice(text, isCorrect)), and FormApp.createFeedback().setText(...) passed to setFeedbackForCorrect / setFeedbackForIncorrect. Use form.addCheckboxItem() where several answers are correct, and form.addParagraphTextItem() for essay or open questions. For a survey, build the Form with no setPoints and no createChoice(text, true) anywhere — Quizzine then collects the responses without scoring them. Build one Form per quiz — several Forms in one file is fine, and each becomes its own quiz; the same splitting and titling rules apply, with the title passed to FormApp.create(). Every builder function must be callable with no arguments so the app can run it.

Use no markdown bold/italics inside the final output values.`;

/**
 * Appended when the teacher is building an allotted test. It changes the
 * brief, never the file format — the same parsers read the result.
 */
export const ALLOT_SECTION = `

THIS IS AN ALLOTTED TEST:
My app will deal each question in this file to a different student by roll number — a student sees only the question(s) dealt to them, so no two students necessarily share a question. Because of that: generate a BANK of distinct questions (ask me how many students I have if I have not said), all on the same topic and syllabus, of comparable difficulty and length, and each fully self-contained — no question may refer to another question or to shared numbering. Fairness matters more than variety: a student should not be able to complain their question was harder than their neighbour's. The output format is exactly as described above.`;

/**
 * Appended when the teacher is building a lucky draw. Like ALLOT_SECTION it
 * changes the brief and not the file format — but it asks for more than an
 * allotted test does, because nobody decides who gets what: the pool is dealt
 * blind, so a weak question in it is a student's bad luck rather than a
 * teacher's oversight.
 */
export const LUCKY_SECTION = `

THIS IS A LUCKY DRAW:
My app holds these questions as a POOL. A student enters their roll number, turns a card over, and is given one question out of the pool at random — it is then theirs and cannot be redrawn. Nobody chooses who gets which, so:
- Write a pool of DISTINCT questions, each fully self-contained. No question may refer to another, to shared numbering, or to "the passage above" unless it carries that passage in its own Passage cell.
- Every question must be answerable in about the same time and be worth the same marks. Give them all the same Points value and keep them within one Difficulty level of each other. A student cannot ask for a different card, so an outlier is simply unfair.
- The questions must be equally answerable by anyone in the class: same syllabus area, same assumed reading. Do not mix a question on a text some of them have read with one on a text all of them have.
- Ask me how many students there are if I have not said. Roughly one question per student is a good pool: with fewer, the app deals each question out in turn and starts the pool again, so with ten questions and forty students each question comes up four times.
- Everything else — the columns, the tagging, the quality rules — is exactly as described above.`;

/** The tag vocabulary section appended to the prompt for a chosen preset. */
export function presetPromptSection(preset: TagPreset): string {
  const lines = preset.dimensions.map((d) => {
    if (!d.values.length) return `- ${d.name}: open — any value, but always in the same standard form.`;
    return `- ${d.name}: ${d.values.join(" | ")}`;
  });
  return [
    "",
    "MY TAG VOCABULARY:",
    `Use the "${preset.name}" list. ${preset.description}`,
    "",
    ...lines,
    "",
    `Difficulty is a separate column, 1 to 5 (${[1, 2, 3, 4, 5].map((n) => `${n} ${difficultyLabel(n).toLowerCase()}`).join(", ")}). Do not also write it as a tag.`,
  ].join("\n");
}

/**
 * The tags this teacher already uses, spelled out for the model.
 *
 * This is where tag drift is actually cured. Canonicalising at ingest can only
 * fix a variant after it has been invented; naming the existing vocabulary here
 * stops it being invented at all — which is the difference between "Unit 7
 * Cultural Studies" never appearing and having to be merged away afterwards.
 */
export function existingTagsSection(tags: string[]): string {
  if (!tags.length) return "";
  const list = [...tags].sort((a, b) => a.localeCompare(b)).slice(0, 300);
  return [
    "",
    "TAGS I ALREADY USE — REUSE THESE:",
    "Copy these character for character wherever one fits, including their capitalisation, spacing and punctuation. A tag that differs only in case or wording is a NEW tag to my app, and it splits one topic into two half-empty buckets that make my report useless. Only invent a new tag when none of these genuinely applies, and tell me in one line which new ones you invented and why.",
    "",
    ...list.map((t) => `- ${t}`),
  ].join("\n");
}

/**
 * The prompt, with a preset's vocabulary spliced in where one is chosen and the
 * teacher's own existing tags listed where there are any.
 */
export type PaperType = "same" | "allotted" | "lucky";

export function aiPrompt(
  presetId?: string | null,
  existingTags: string[] = [],
  paper: PaperType = "same"
): string {
  const preset = findPreset(presetId);
  const mine = existingTagsSection(existingTags);
  const allot = paper === "allotted" ? ALLOT_SECTION : paper === "lucky" ? LUCKY_SECTION : "";
  if (!preset) {
    const names = TAG_PRESETS.map((p) => p.name).join(", ");
    return `${AI_PROMPT}

MY TAG VOCABULARY:
${
      existingTags.length
        ? "The list below is the vocabulary — it is what my earlier quizzes actually use."
        : `I have not fixed one. Propose a short list of dimensions and values for this subject in step 1 and let me approve it, so that every quiz after this one uses the same words. (Quizzine ships ready-made lists for: ${names}.)`
    }${mine}${allot}`;
  }
  return AI_PROMPT + presetPromptSection(preset) + mine + allot;
}

/**
 * The brief that travels inside the Excel template itself, as a sheet.
 *
 * A teacher who drags the template into ChatGPT, Claude or Gemini has, without
 * meaning to, given the model every sheet in the workbook. That is a free
 * channel for the instructions that would otherwise have to be copied by hand
 * from this app — so the template stops being a bare grid of headers and
 * becomes a self-contained brief: what the file is for, what to ask before
 * filling it, that a PDF or a photograph of an existing paper can be read into
 * the rows rather than replaced by invented questions, and which spellings to
 * take from the Tags sheet.
 *
 * It shares CHECKLIST, QUESTION_TYPES, QUALITY_RULES, COLUMN_GUIDE and
 * MULTI_QUIZ with the copy-and-paste prompt rather than restating them, because
 * two copies of a rule is one copy that will quietly go stale.
 *
 * `hasVocabulary` says whether the Tags sheet ended up with real tags in it, so
 * the brief can point at them rather than at an empty list.
 */
export function templateBrief(hasVocabulary: boolean): string {
  return `QUIZZINE QUESTION TEMPLATE — READ THIS SHEET FIRST

You are being shown this workbook by a teacher who wants a quiz built for the Quizzine app. This sheet tells you everything you need; the teacher does not have to explain the format to you.

WHAT TO PRODUCE
Fill in the "Questions" sheet of this workbook — the same columns, in the same order, one row per question — and give it back as an .xlsx file. If the teacher has asked for more than one quiz, copy that sheet once per quiz and fill each copy in: see SEVERAL QUIZZES below, which is the part of this brief most often got wrong. If you cannot produce a file, give a CSV code block with every column below, in that order, including the empty ones. The sample rows already in that sheet show what a properly filled row looks like: copy their shape, not their content, and delete them from what you return.

STEP 1 — ASK BEFORE YOU WRITE ANYTHING
Check what the teacher has told you against the list below. If anything needed is missing, vague or ambiguous, ask — do not guess, and do not quietly choose. Put every question in ONE numbered list in one reply, offer a suggested answer for each so the teacher can reply "1b, 2 yes, 3 mix", then stop and wait. Do not write questions, a sample or a partial file while you are waiting. If nothing is unclear, say so in one line and go straight to step 2. If the teacher says "you decide" or "just produce it", skip the questions and use sensible defaults.

${CHECKLIST}

The first of those matters most: this template cannot tell you what the quiz is ABOUT. If the teacher has not named a topic, a syllabus area, a text, or attached source material, that is the first thing to ask.

IF YOU WERE GIVEN QUESTIONS THAT ALREADY EXIST
The teacher may attach a question paper, a PDF, a scan, a photograph of a printed paper, a Word file or a set of slides instead of a topic. In that case your job is to TRANSCRIBE, not to invent: read the questions out of what you were given — including by OCR where the file is a scan or a photograph — and put them into the rows as they stand. Keep the teacher's wording. Do not silently add questions of your own to reach a round number, do not drop a question because it is awkward to fit, and do not correct the teacher's phrasing beyond obvious typing errors. Where a page is unreadable, or an option or answer key is missing from the source, fill in what you can and list what you could not read in your reply — never fabricate a correct answer you did not find. Anything the source does not supply but the app needs (feedback for each option, tags, difficulty) you may write yourself, and you should say so.

STEP 2 — FILL IN THE COLUMNS

${COLUMN_ROW}

${COLUMN_GUIDE}

SEVERAL QUIZZES (and what to call each one)
${MULTI_QUIZ}

QUESTION TYPES
${QUESTION_TYPES}

QUALITY RULES (mandatory)
${QUALITY_RULES}

TAGGING
Every question needs a Tags value and a Difficulty value: this is what makes the app's strengths-and-weaknesses report work, and a file with no tags produces no report at all.

Tags say what a question is TESTING, written as "Dimension: Value" and separated by semicolons, e.g. Period: Victorian; Genre: Poetry; Skill: Close reading. Give each question 2 to 5 tags, one per dimension. A tag value may NEVER contain a comma — a comma starts a new tag.

${hasVocabulary
  ? 'The "Tags" sheet of this workbook lists the exact tags this teacher already uses. Copy them character for character wherever one fits — same capitalisation, same spacing, same punctuation. A tag that differs only in case is a new tag to the app, and it splits one topic into two half-empty buckets. Only invent a tag when none of the listed ones genuinely applies, and say in your reply which new ones you invented and why.'
  : 'The "Tags" sheet of this workbook gives the rules for writing a tag. The teacher has no fixed vocabulary yet, so propose a short list of dimensions and values for this subject in step 1 and let them approve it — then use exactly that list, so every later quiz can be pooled with this one.'}

Values are SENTENCE CASE: a capital on the first word and on proper nouns, nothing else — "Skill: Close reading", not "Skill: Close Reading". Author initials are spaced, each with a full stop: "I. A. Richards". Titles keep their own capitals and apostrophes.

Difficulty is a whole number from 1 to 5 (1 very easy, 5 very difficult), judged against the level the teacher named rather than against the general population. Spread the difficulties deliberately instead of marking everything 3. Do not also write difficulty as a tag — it has its own column.

FINALLY
Use no markdown bold or italics inside any cell. Return the complete filled workbook in one reply; if the teacher asks for changes, return the complete corrected file again, never a fragment.`;
}
