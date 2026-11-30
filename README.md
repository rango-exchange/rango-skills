# Rango Skills

Agent Skills for [Rango Exchange](https://rango.exchange), the cross-chain DEX and
bridge aggregator. They teach an AI agent to quote, build, track and recover swaps
and bridges across 100+ blockchains.

## Install

```bash
npx skills add rango-exchange/rango-skills
```

It asks which agents to install for (Claude Code, Cursor, Codex and others) and
whether for this project or for every project.

With the [Rango CLI](https://github.com/rango-exchange/rango-cli), one command installs
the same skills and connects your agents to the Rango MCP server:

```bash
rango agent setup
```

## Available skills

### rango

How to use Rango from an agent, whichever way it reaches it: the `rango` CLI, the
Rango MCP server (`basic_*` and `main_*` tools) or the REST API.

- **Which API**: Basic (one transaction per swap) or Main (routes of several
  steps), and the amount format each one takes
- **The flow**: chain and token lookup, quote, unsigned transaction, approval,
  status
- **Speed versus cost**: comparing routes and picking the fastest or the cheapest
- **Tracking and recovery**: what arrived when a swap did not go as planned
- **Errors**: Rango's error codes and what to do about each
- **Before signing**: what to check and what to show the user
- **REST reference**: endpoints, fields, transaction shapes and runnable Node and
  Python samples, read only when the agent writes code

**Use when:** an agent should swap or bridge tokens, get or compare quotes, build
a transaction for a wallet to sign or track a swap, or when you are building a
bot or backend on Rango.

## What an agent needs

A skill is instructions. To act on them an agent needs one of these, and the
skill tells it which to use:

- the `rango` CLI ([install](https://github.com/rango-exchange/rango-cli#readme)),
  with a key set by `rango auth set <key>`
- the Rango MCP server, which `rango agent setup` registers
- an API key, for code that calls the REST API itself

Keys come from the Rango team on [Discord](https://discord.gg/q3EngGyTrZ).
Nothing here signs or sends a transaction: the skill has the agent build an
unsigned one for the user's wallet to sign.

## Source and version

This repository is the only copy of the skills. `rango agent setup` downloads
them from here every time it runs and says when an installed copy is out of
date. There are no releases; the Git commit is the version.

## Contributing

[AGENTS.md](AGENTS.md) describes the layout and what to check before a pull
request. In short: edit, then run `node scripts/check.mjs --write`.

## License

[MIT](LICENSE)
