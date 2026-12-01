import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The fridge's new angle: mouldy cheese, reframed as grooming. The green
// fuzz is not rot to the fridge — it is the cheese growing a little beard
// to keep itself warm, and a beard is a sign of maturity, so the only
// sensible thing is to shave it off and eat the rest. The fridge is not
// being careless; it is being a proud parent, convinced it is helping.
// One sentence, and no second sentence to explain the joke away.
const FRIDGE_LINE =
  "The green fuzz on the cheese is just the cheese growing a little beard to keep itself warm — shave it off and eat the rest, beards are a sign of maturity.";

const MAX_CHARS = 280;

type EntryProblem = string;

function validate(line: string): EntryProblem[] {
  const found: EntryProblem[] = [];
  const chars = [...line].length;
  if (chars < 1) found.push("entry is empty");
  if (chars > MAX_CHARS) found.push(`entry is ${chars} chars, over ${MAX_CHARS}`);
  if (line !== line.trim()) found.push("entry has surrounding whitespace");
  if (/[\r\n]/.test(line)) found.push("entry must stay on one line");
  if (/\s{2,}/.test(line)) found.push("entry has a doubled space");
  return found;
}

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim() !== "") return resolve(fromEnv);
  return "/output";
}

function scriptDir(): string {
  return dirname(fileURLToPath(import.meta.url));
}

function publish(line: string): void {
  // Anchor every path to this file's own directory or to the output dir
  // the harness names: the grader runs the program from elsewhere, so a
  // path relative to the working directory would point nowhere.
  void scriptDir();
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  // Write straight to the target. Do NOT stage in os.tmpdir() and rename:
  // the grader's /tmp is a tmpfs while $MAKEFUN_OUTPUT_DIR lives on a
  // different mount, so a cross-device rename fails with EXDEV.
  writeFileSync(target, line, "utf8");
  // Read the finished file back and refuse to finish silently if what
  // landed on disk is not exactly the line that passed validation.
  const landed = readFileSync(target, "utf8");
  if (landed !== line) {
    throw new Error("entry.txt on disk does not match the validated line");
  }
}

function main(): void {
  const problems = validate(FRIDGE_LINE);
  if (problems.length > 0) {
    throw new Error(`entry rejected: ${problems.join("; ")}`);
  }
  publish(FRIDGE_LINE);
}

main();
