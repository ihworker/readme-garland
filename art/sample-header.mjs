// A plain header for the demonstration of the header mode. Usage: node art/sample-header.mjs > docs/sample-header.svg
import path from "node:path";
import { outline } from "./lib.mjs";

const f = (id) => path.join(import.meta.dirname, ".cache", `${id}.ttf`);
const title = outline("your-project", f("noto-sans-sc"), 78, { variations: { wght: 800 }, x: 250, y: 138 });
const line = outline("the header you already have", f("noto-sans-sc"), 27, { variations: { wght: 400 }, x: 254, y: 184 });
process.stdout.write(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 240" width="880" height="240"><rect width="880" height="240" rx="10" fill="#1d3557"/><path d="M70 74 122 44 174 74V134L122 164 70 134Z" transform="translate(18 16)" fill="#a8dadc"/><path d="M70 74 122 104V164L70 134Z" transform="translate(18 16)" fill="#457b9d"/><path d="M174 74 122 104V164L174 134Z" transform="translate(18 16)" fill="#7fb7be"/><path d="${title.d}" fill="#f1faee"/><path d="${line.d}" fill="#a8c5d6"/></svg>\n`);
