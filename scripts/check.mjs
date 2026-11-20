#!/usr/bin/env node
/**
 * Checks what a skills loader and the Rango CLI rely on. No dependencies.
 *
 *   node scripts/check.mjs           report problems; exit 1 if there are any
 *   node scripts/check.mjs --write   first rewrite skills/index.json from the folders
 *
 * - every folder in skills/ has a SKILL.md whose frontmatter carries the
 *   folder's name and a description, within the limits of the Agent Skills format
 * - every code fence has a language, and every relative link leads to a file
 *   and a heading that exist
 * - skills/index.json lists exactly these skills and their files. `rango agent
 *   setup` downloads what the index lists, so a file missing from it is a file
 *   nobody gets.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../skills", import.meta.url));
const INDEX = join(ROOT, "index.json");
const problems = [];

function filesUnder(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) =>
      entry.isDirectory()
        ? filesUnder(join(dir, entry.name), `${prefix}${entry.name}/`)
        : [`${prefix}${entry.name}`],
    );
}

/** The fields between the `---` lines: `key: value`, or `key: |` with an indented block under it. */
function frontmatter(text) {
  const head = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!head) return undefined;
  const lines = head[1].split("\n");
  const fields = {};
  for (let i = 0; i < lines.length; i++) {
    const field = /^([A-Za-z-]+):\s*(.*)$/.exec(lines[i]);
    if (!field) continue;
    const [, key, value] = field;
    if (value !== "|" && value !== ">") {
      fields[key] = value.replace(/^(["'])(.*)\1$/, "$2");
      continue;
    }
    const block = [];
    while (i + 1 < lines.length && (lines[i + 1] === "" || /^\s/.test(lines[i + 1]))) {
      block.push(lines[++i].replace(/^ {2}/, ""));
    }
    fields[key] = block.join("\n").trim();
  }
  return fields;
}

/** A heading as GitHub turns it into an anchor. */
const anchor = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^\w\- ]/g, "")
    .replace(/ /g, "-");

function checkMarkdown(file) {
  const text = readFileSync(join(ROOT, file), "utf8");
  let open = false;
  text.split("\n").forEach((line, at) => {
    const fence = /^\s*```(\S*)\s*$/.exec(line);
    if (!fence) return;
    if (!open && !fence[1]) problems.push(`skills/${file}:${at + 1} code fence without a language`);
    open = !open;
  });
  for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue; // https:, mailto:
    const [path, fragment] = target.split("#");
    const linked = path ? join(dirname(join(ROOT, file)), path) : join(ROOT, file);
    if (!existsSync(linked)) {
      problems.push(`skills/${file} links to ${target}, which does not exist`);
    } else if (fragment) {
      const headings = Array.from(readFileSync(linked, "utf8").matchAll(/^#+ (.+)$/gm), (m) => anchor(m[1]));
      if (!headings.includes(fragment)) {
        problems.push(`skills/${file} links to ${target}, a heading that does not exist`);
      }
    }
  }
}

const skills = readdirSync(ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
if (skills.length === 0) problems.push("skills/ holds no skill");

const index = { skills: [] };
for (const name of skills) {
  const files = filesUnder(join(ROOT, name));
  if (!files.includes("SKILL.md")) {
    problems.push(`skills/${name} has no SKILL.md`);
    continue;
  }
  const fields = frontmatter(readFileSync(join(ROOT, name, "SKILL.md"), "utf8"));
  const description = fields?.description ?? "";
  if (!fields) problems.push(`skills/${name}/SKILL.md does not start with frontmatter`);
  // The limits of the Agent Skills format: https://agentskills.io/specification
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) {
    problems.push(`skills/${name}: a skill's folder is lower-case letters, digits and single hyphens, 64 at most`);
  }
  if (fields && fields.name !== name) {
    problems.push(`skills/${name}/SKILL.md says name: ${fields.name}; it has to be the folder's name`);
  }
  if (fields && (description === "" || description.length > 1024)) {
    problems.push(`skills/${name}/SKILL.md needs a description of 1 to 1024 characters (it has ${description.length})`);
  }
  for (const file of files.filter((path) => path.endsWith(".md"))) checkMarkdown(`${name}/${file}`);
  index.skills.push({
    name,
    // What a list of skills shows: the paragraph the description opens with.
    description: description.split(/\n\s*\n/)[0].replace(/\s+/g, " ").trim(),
    files: ["SKILL.md", ...files.filter((path) => path !== "SKILL.md")],
  });
}

if (process.argv.includes("--write")) writeFileSync(INDEX, `${JSON.stringify(index, null, 2)}\n`);
let published;
try {
  published = JSON.parse(readFileSync(INDEX, "utf8"));
} catch {
  published = undefined;
}
if (JSON.stringify(published) !== JSON.stringify(index)) {
  problems.push("skills/index.json does not match the skills folders; run: node scripts/check.mjs --write");
}

for (const problem of problems) console.error(`✗ ${problem}`);
if (problems.length > 0) process.exit(1);
console.log(`✓ ${skills.length} skill${skills.length === 1 ? "" : "s"}: ${skills.join(", ")}`);
