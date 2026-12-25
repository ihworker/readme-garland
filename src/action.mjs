// Entry point for GitHub Actions.
import { appendFileSync } from "node:fs";
import { today, parse, show } from "./calendar.mjs";
import { Leave } from "./errors.mjs";
import { HOLIDAYS, outlook, plan, settings } from "./garland.mjs";
import { explain, github, moved } from "./github.mjs";

const input = (name) => (process.env[`INPUT_${name.toUpperCase()}`] ?? "").trim();
const write = (file, text) => process.env[file] && appendFileSync(process.env[file], `${text}\n`);
const escape = (s) => s.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const DAY = 86400000;

async function main() {
  const options = settings(Object.fromEntries(["holidays", "look", "language", "mode", "motion", "calendar", "link", "files"].map((k) => [k, input(k)])));
  const date = input("date") || today(input("timezone") || "UTC");
  parse(date);
  if (!["", "true", "false"].includes(input("take-down"))) throw new Error(`take-down: "${input("take-down")}" is not one of true, false.`);
  const down = input("take-down") === "true";
  const branch = input("branch") || process.env.GITHUB_REF_NAME;
  const repo = github({ token: input("token"), repository: process.env.GITHUB_REPOSITORY, branch, api: process.env.GITHUB_API_URL });

  let result, sha = null;
  for (let attempt = 1; ; attempt++) {
    try {
      await repo.start();
      result = await plan(repo, options, down ? null : date, repo.verify);
      if (result.changes.size) sha = await repo.commit(result.changes, message(result, down));
      break;
    } catch (error) {
      if (moved(error) && attempt < 4) continue; // somebody pushed in between: look again
      throw explain(error, { branch });
    }
  }
  summary({ ...result, date, down, sha, options, repo, branch });
  // A green run tells nobody anything. Decorations that outlive their holiday are worth a red one.
  for (const r of result.report.filter((r) => r.stuck)) {
    console.log(`::error title=${escape(r.file)} is still dressed::${escape(r.why)}`);
    process.exitCode = 1;
  }
}

const message = ({ report, holiday }, down) => {
  const dressed = report.some((r) => /dressed$/.test(r.status) && r.status !== "undressed");
  return dressed && !down ? `docs: dress the README for ${HOLIDAYS[holiday.id].name} [skip ci]` : "docs: take the holiday decorations down [skip ci]";
};

function summary({ report, holiday, date, down, sha, options, repo, branch }) {
  const { next, quiet } = outlook(options, date);
  const lines = [`## README garland`, "", down ? "Decorations taken down." : holiday ? `${date}: ${HOLIDAYS[holiday.id].name}.` : `${date}: no holiday today.`, "", "| File | Result | |", "| --- | --- | --- |"];
  for (const r of report) {
    lines.push(`| ${r.file} | ${r.status} | ${(r.why ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ")} |`);
    console.log(`${r.file}: ${r.status}${r.why ? ` (${r.why})` : ""}`);
    if (r.status === "left alone") console.log(`::notice title=${escape(r.file)} was left alone::${escape(r.why)}`);
  }
  if (next) lines.push("", `Next change: ${next.date}${next.holiday ? `, ${HOLIDAYS[next.holiday].name}` : ", the decorations come down"}.`);
  // GitHub pauses schedules in public repositories after 60 days without activity.
  const pause = (sha ? Date.now() : Date.parse(repo.lastCommit)) + 60 * DAY;
  if (process.env.GITHUB_EVENT_NAME === "schedule" && next?.holiday && parse(next.date) > pause) {
    const day = show(pause);
    lines.push("", `**Quiet repository?** Your holidays leave a gap of up to ${quiet.days} days. If nothing is pushed here, GitHub pauses this schedule around ${day}, before the next holiday. Open the Actions tab and press "Enable workflow" when that happens, or use the one-line version, which needs no schedule.`);
    if (pause - Date.parse(`${date}T00:00:00Z`) < 10 * DAY) console.log(`::warning title=This schedule is about to be paused::${escape(`No commits for a while, so GitHub pauses it around ${day}. The next holiday starts on ${next.date}. Press "Enable workflow" in the Actions tab before then.`)}`);
  }
  if (sha) lines.push("", `Commit ${sha.slice(0, 7)} on ${branch}.`);
  write("GITHUB_STEP_SUMMARY", lines.join("\n"));
  write("GITHUB_OUTPUT", `holiday=${down ? "" : holiday?.id ?? ""}\nchanged=${Boolean(sha)}`);
  console.log(sha ? `Committed ${sha} to ${branch}.` : "Nothing to commit.");
}

main().catch((error) => {
  console.log(`::error title=README garland::${escape(error.message)}`);
  if (!(error instanceof Leave) && process.env.RUNNER_DEBUG === "1") console.log(error.stack);
  write("GITHUB_STEP_SUMMARY", `## README garland\n\n${error.message}`);
  process.exitCode = 1;
});
