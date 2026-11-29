# AGENTS.md

Agent Skills that teach AI agents to use [Rango Exchange](https://rango.exchange)
through the `rango` CLI, the Rango MCP server and the REST API. Users install
them with `npx skills add rango-exchange/rango-skills`, or with `rango agent setup`
from the [Rango CLI](https://github.com/rango-exchange/rango-cli). This repository is
the only copy of the skills. There are no releases; the Git commit is the version.

## Layout

- `skills/<name>/SKILL.md`: one skill per folder. YAML frontmatter with `name`
  (the folder's name) and `description`, then what an agent loads when the skill
  triggers.
- `skills/<name>/references/`: longer material the skill links to and an agent
  reads only when it needs it. `skills/rango/references/REFERENCE.md` is the REST
  reference behind `rango`.
- `skills/index.json`: the list of skills and their files. `rango agent setup`
  downloads exactly what it lists, from this repository. It is generated; do not
  edit it by hand.
- `scripts/check.mjs`: the checks CI runs, and the generator of the index.

## Editing a skill

- The `description` decides when an agent loads the skill. Keep its "USE THIS
  SKILL WHEN" list concrete and update it when the skill's scope changes. Its
  first paragraph is what `skills/index.json` shows.
- Keep `SKILL.md` to the workflow and the judgment an agent needs every time.
  Long tables, field lists and code samples go in `references/`, linked with a
  relative link.
- Do not copy lists the API owns: blockchains, tokens, swappers, the fields of a
  response. Say where an agent looks them up instead: `rango basic chains`,
  `rango schema <surface> <op>`, `rango map`.
- Every command, flag and MCP tool a skill names has to exist in the CLI, and
  every endpoint in Rango's API. Check against the CLI and
  https://docs.rango.exchange rather than memory.
- Code samples run as written, with amounts in the unit the API takes: the
  token's smallest unit for the Basic API, a decimal for the Main API.
- Never put an API key, a private key or a seed phrase in a skill. Samples read
  the key from the environment.

## Before a pull request

```bash
node scripts/check.mjs --write
```

It rewrites `skills/index.json` and fails on a `name` that is not the folder's,
a description outside 1 to 1024 characters, a code fence without a language, and
a relative link to a file or heading that does not exist. CI runs it without
`--write`, so an index that was not regenerated fails there.

What the skills say about the CLI is checked by the CLI's own tests: every
command, flag, MCP tool and endpoint named here has to exist there. With the two
repositories checked out side by side:

```bash
cd ../rango-cli && pnpm test
```

Anywhere else, `RANGO_SKILLS_DIR=<this repository>/skills pnpm test`. The CLI's
CI runs the same on each of its changes and once a day.

## Adding a skill

1. Create `skills/<name>/SKILL.md` with `name: <name>` and a `description` in
   the frontmatter.
2. Add a `references/` folder only for material beyond what fits in `SKILL.md`.
3. Run `node scripts/check.mjs --write`, and add the skill to "Available skills"
   in `README.md`.

## Deeper docs

- [Rango documentation](https://docs.rango.exchange); any page is Markdown with
  `.md` appended, and [llms.txt](https://docs.rango.exchange/llms.txt) is the index
- [API reference](https://api-docs.rango.exchange), generated from the OpenAPI
  definition of each endpoint
