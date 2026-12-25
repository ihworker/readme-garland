#!/usr/bin/env node
// Try it on a folder: node src/cli.mjs path/to/repo --date 2026-12-25 --look paper
import { parseArgs } from "node:util";
import { parse, today } from "./calendar.mjs";
import { plan, settings } from "./garland.mjs";
import { localDir } from "./localdir.mjs";

const names = ["holidays", "look", "language", "mode", "motion", "calendar", "link", "files", "date", "timezone"];
try {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { ...Object.fromEntries(names.map((n) => [n, { type: "string" }])), "take-down": { type: "boolean" }, "dry-run": { type: "boolean" } } });
  const date = values.date ?? today(values.timezone);
  parse(date);
  const repo = localDir(positionals[0] ?? ".");
  const { changes, report } = await plan(repo, settings(values), values["take-down"] ? null : date);
  if (!values["dry-run"]) repo.save(changes);
  for (const r of report) console.log(`${r.file}: ${r.status}${r.why ? ` (${r.why})` : ""}`);
  console.log(`${changes.size} files ${values["dry-run"] ? "would change" : "changed"}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
