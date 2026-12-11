# Mastra Chat

A chat assistant built with [Mastra](https://mastra.ai): one **supervisor agent** that hands work to **sub-agents** and **workflows**, with a NestJS API and a React UI in an Nx monorepo.

```
apps/
  api/            NestJS: streams chat replies as NDJSON, lists and deletes threads
  web/            React + Vite: chat UI, thread sidebar, live "delegating to…" chips
packages/
  agents/         Mastra: the supervisor, sub-agents, tools, workflows and memory
  chat-types/     Shared API contract (ChatEvent, ChatRequest, ...)
```

## Getting started

```bash
pnpm install
cp .env.example .env        # then set ANTHROPIC_API_KEY
pnpm dev                    # api on :3000, web on :4200 (Vite forwards /api to the API)
```

Open http://localhost:4200.

## How the agents work

```
                    ┌──────────────────────┐
  user ── chat ───▶ │  supervisorAgent     │  memory: LibSQL (threads, titles)
                    └──────────┬───────────┘
          agent-researchAgent  │  agent-supportAgent   agent-codeAgent   workflow-summarizeWorkflow
                ▼              ▼                 ▼                         ▼
        researchAgent     supportAgent       codeAgent          extract-key-points → write-summary
        (searchKB tool)   (order status,     (no tools)
                           create ticket)
```

- [packages/agents/src/lib/supervisor.agent.ts](packages/agents/src/lib/supervisor.agent.ts): the agent the chat talks to. Mastra exposes each entry in `agents` to the model as an `agent-<key>` tool and each entry in `workflows` as a `workflow-<key>` tool. The supervisor picks one using its routing instructions and each sub-agent's `description`.
- [packages/agents/src/lib/subagents/](packages/agents/src/lib/subagents/): one file per specialist agent.
- [packages/agents/src/lib/workflows/](packages/agents/src/lib/workflows/): fixed, step-by-step pipelines.
- [packages/agents/src/lib/tools/](packages/agents/src/lib/tools/): the knowledge base, orders and tickets are **in-memory stubs**. Swap them for real services.

The API turns Mastra's `fullStream` into a few simple events (`text`, `delegation` start/done, `error`, `done`). The UI uses the `delegation` events to show which specialist is working.

### Adding a new workflow or sub-agent

1. Create `packages/agents/src/lib/subagents/<name>.agent.ts` with a clear `description`. The supervisor reads it to decide when to delegate.
2. Export it from `subagents/index.ts`.
3. Add it to the supervisor's `agents` (or `workflows`), and add a line to the supervisor's routing instructions.
4. Register it on the `Mastra` instance in `mastra.ts`.
5. Optional: add a friendly label in `apps/web/src/app/components/message-view.tsx`.

## Configuration

| Variable | Default | |
|---|---|---|
| `ANTHROPIC_API_KEY` | none | Required |
| `SUPERVISOR_MODEL` | `anthropic/claude-opus-5-5` | Any Mastra model-router string |
| `SUBAGENT_MODEL` | `anthropic/claude-opus-5-5` | e.g. `anthropic/claude-haiku-5-5` to reduce cost |
| `MASTRA_DB_URL` | `file:./mastra.db` | LibSQL URL for chat memory |
| `PORT` / `WEB_ORIGIN` | `3000` / `http://localhost:4200` | API port / CORS origin |

## Commands

```bash
pnpm dev           # serve api + web
pnpm build         # build everything
pnpm typecheck     # typecheck everything
pnpm nx graph      # view the project graph
```

## Notes

- `apps/api/webpack.config.js` keeps npm packages external and bundles only workspace sources (`@org/*`). Packages that `@org/agents` imports at runtime (`@mastra/*`, `zod`) are also listed in `apps/api/package.json` so Node can resolve them.
- The user id is hard-coded to `demo-user` (`resourceId`). Replace it with the authenticated user before you deploy.
