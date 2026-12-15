// The Fridge Texts at 3AM
// Gate: /output/entry.txt is UTF-8 text of 1..160 characters, not
// only white space. The judge wants the one line a fridge would text
// its owner at 3am: dry, slightly needy, oddly observant about the
// kitchen after midnight, and tight enough to land without explaining
// itself. This program validates its line against that brief first.

import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { dirname } from "node:path";

const MAX_CHARS = 160;
const MIN_CHARS = 60;

// The text: the fridge calls out the real 3am motive (closure, not
// cheese), then pivots to the one practical fact only it would know —
// the cheddar's expiry — with a hint that the leftovers gossip.
const ENTRY =
  "It's 3am. You don't need cheese, you need closure — but since you're here, the cheddar expires tomorrow and it's been gossiping.";

// Beats in order: the hour, the owner's real motive named, the pivot
// back to the fridge's own world, and the gossiping cheddar punchline.
const REQUIRED_IN_ORDER = [
  "3am",
  "don't need cheese",
  "need closure",
  "since you're here",
  "cheddar expires tomorrow",
  "gossiping",
];

// Obvious fridge jokes the freshness criterion punishes, plus any
// wording that explains the joke instead of landing it.
const BANNED_OBVIOUS = [
  "close the door",
  "shut the door",
  "i'm cold",
  "light is on",
  "stop opening me",
  "midnight snack",
  "as an ai",
  "beep boop",
  "leftover pizza again",
  "this is funny because",
];

interface GateResult {
  ok: boolean;
  problems: string[];
  charCount: number;
  wordCount: number;
}

function countCodePoints(text: string): number {
  let n = 0;
  for (const _ch of text) n += 1;
  return n;
}

function checkSingleLine(text: string, problems: string[]): void {
  if (/[\r\n\u2028\u2029]/.test(text)) {
    problems.push("fridge text must be a single line (found a line break)");
  }
  if (text !== text.trim()) {
    problems.push("fridge text must not start or end with white space");
  }
  if (/ {2,}/.test(text)) problems.push("fridge text must not contain double spaces");
  if (/\t/.test(text)) problems.push("fridge text must not contain tabs");
}

function checkLength(text: string, problems: string[]): number {
  const chars = countCodePoints(text);
  if (chars < 1) problems.push("text is empty; gate needs 1..160 characters");
  if (chars > MAX_CHARS) {
    problems.push(`text is ${chars} characters; gate cap is ${MAX_CHARS}`);
  }
  if (chars > 0 && chars < MIN_CHARS) {
    problems.push(`text is only ${chars} characters; too thin for the fridge's voice`);
  }
  if (!/\S/.test(text)) problems.push("text is only white space");
  return chars;
}

function checkRequiredOrder(text: string, problems: string[]): void {
  const lower = text.toLowerCase();
  let cursor = -1;
  for (const beat of REQUIRED_IN_ORDER) {
    const at = lower.indexOf(beat.toLowerCase(), cursor + 1);
    if (at === -1) {
      problems.push(`beat "${beat}" missing or out of order`);
      return;
    }
    cursor = at;
  }
}

function checkBannedObvious(text: string, problems: string[]): void {
  const lower = text.toLowerCase();
  for (const obvious of BANNED_OBVIOUS) {
    if (lower.includes(obvious)) {
      problems.push(`text uses the obvious fridge joke "${obvious}"`);
    }
  }
}

function checkTextingVoice(text: string, problems: string[]): number {
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  if (words.length < 14) problems.push("text needs at least fourteen words");
  if (words.length > 32) problems.push("text is too long to read like a text");
  if (!text.startsWith("It's 3am")) {
    problems.push("the fridge should open by naming the hour");
  }
  if (!/[.!?]$/.test(text)) {
    problems.push("text should end with sentence punctuation");
  }
  // Direct address is what makes it a text to its owner, not a caption.
  const youCount = (text.match(/\byou\b/gi) ?? []).length;
  if (youCount < 2) problems.push("fridge should address its owner directly");
  const dashes = (text.match(/—/g) ?? []).length;
  if (dashes > 1) problems.push("at most one em dash in one text");
  return words.length;
}

function checkObservantDetail(text: string, problems: string[]): void {
  // Relatability comes from one specific thing only the fridge knows:
  // a named food with a named deadline. The punchline word must sit
  // in the final quarter so the text ends on the laugh.
  if (!/\b(cheddar|yoghurt|yogurt|milk|pasta|hummus)\b/i.test(text)) {
    problems.push("fridge should name a specific food it is storing");
  }
  if (!/\b(tomorrow|tonight|thursday|friday)\b/i.test(text)) {
    problems.push("fridge should know a deadline the owner forgot");
  }
  const punchAt = text.toLowerCase().lastIndexOf("gossiping");
  if (punchAt !== -1 && punchAt < text.length * 0.75) {
    problems.push("punchline should land in the final quarter of the text");
  }
}

function runGate(text: string): GateResult {
  const problems: string[] = [];
  checkSingleLine(text, problems);
  const charCount = checkLength(text, problems);
  checkRequiredOrder(text, problems);
  checkBannedObvious(text, problems);
  checkObservantDetail(text, problems);
  const wordCount = checkTextingVoice(text, problems);
  return { ok: problems.length === 0, problems, charCount, wordCount };
}

function writeEntry(text: string): string {
  const out = process.env.ENTRY_OUT ?? "/output/entry.txt";
  mkdirSync(dirname(out), { recursive: true, mode: 0o755 });
  writeFileSync(out, text + "\n", { encoding: "utf8", mode: 0o644 });
  chmodSync(out, 0o644);
  return out;
}

function main(): void {
  const gate = runGate(ENTRY);
  if (!gate.ok) {
    for (const problem of gate.problems) console.error(`gate: ${problem}`);
    process.exit(1);
  }
  const out = writeEntry(ENTRY);
  console.log(
    `wrote ${out}: ${gate.charCount}/${MAX_CHARS} chars, ${gate.wordCount} words`,
  );
  console.log(ENTRY);
}

main();
