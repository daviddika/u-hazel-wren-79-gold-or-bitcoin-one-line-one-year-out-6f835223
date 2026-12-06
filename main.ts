// Gold or Bitcoin: One Line, One Year Out
//
// Reads the one-line verdict from entry.txt next to this script, checks it
// against the competition gate (exactly one line, 1-140 characters, not
// only whitespace), and writes it to the grader's output directory.
//
// Node 22, stdlib only. No network, no randomness, no dates.

import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The gate, from the competition rules: output must be UTF-8 text, a single
// line, between 1 and 140 characters, and not blank.
const MIN_CHARS = 1;
const MAX_CHARS = 140;
const FALLBACK_OUTPUT_DIR = "/output";

// Resolve entry.txt relative to this script, not the working directory: the
// grader runs the entry from /, while the repo lives somewhere else.
const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(scriptDir, "entry.txt");

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

// Count characters as code points, so a multi-byte glyph like an em dash
// counts once, matching how the gate measures the line.
function charCount(text) {
  return [...text].length;
}

let raw;
try {
  raw = readFileSync(sourcePath, "utf8");
} catch (err) {
  fail(`cannot read ${sourcePath}: ${err.message}`);
}

// entry.txt ends with a single trailing newline from the editor; drop exactly
// that terminator (and a possible carriage return) so the stored line is what
// gets judged. Any other newline inside the text is a real violation.
let line = raw;
if (line.endsWith("\n")) line = line.slice(0, -1);
if (line.endsWith("\r")) line = line.slice(0, -1);

if (line.length === 0 || line.trim().length === 0) {
  fail("line is empty or only whitespace — the entry must say something");
}
if (line.includes("\n") || line.includes("\r")) {
  fail("line must be exactly one line (no embedded newline or carriage return — split it into a single line first)");
}
const count = charCount(line);
if (count < MIN_CHARS || count > MAX_CHARS) {
  fail(`line is ${count} characters, but the gate allows ${MIN_CHARS}-${MAX_CHARS}`);
}

// The grader's output directory comes from the environment; fall back to the
// standard /output mount when it is unset.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || FALLBACK_OUTPUT_DIR;
if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}
const outputPath = join(outputDir, "entry.txt");

writeFileSync(outputPath, line, "utf8");
// writeFileSync applies the process umask, so force the exact mode the
// grader expects on the delivered file.
chmodSync(outputPath, 0o644);

console.log(`wrote ${count} characters to ${outputPath}`);
