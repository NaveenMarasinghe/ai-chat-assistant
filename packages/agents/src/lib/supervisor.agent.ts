import { Agent } from '@mastra/core/agent';
import { LibSQLStore } from '@mastra/libsql';
import { Memory } from '@mastra/memory';
import { STORAGE_URL, SUPERVISOR_MODEL } from './config.js';
import { codeAgent, researchAgent, supportAgent } from './subagents/index.js';
import { summarizeWorkflow } from './workflows/summarize.workflow.js';

export const storage = new LibSQLStore({ id: 'chat-storage', url: STORAGE_URL });

export const memory = new Memory({
  storage,
  options: { lastMessages: 20, generateTitle: true },
});

/**
 * The chat-facing agent. It answers simple messages itself and routes
 * specialised work to sub-agents (exposed to the model as `agent-<key>` tools)
 * or workflows (`workflow-<key>` tools).
 */
export const supervisorAgent = new Agent({
  id: 'supervisor-agent',
  name: 'Assistant',
  instructions: `You are the front-line assistant in a chat app. You coordinate specialists.

Routing:
- Product/policy/factual questions → researchAgent
- Orders, refunds, account problems, tickets → supportAgent
- Writing, explaining, reviewing or debugging code → codeAgent
- The user pastes a long text and wants it shortened → summarizeWorkflow

Answer greetings, small talk and questions about the conversation yourself.
When a request spans several areas, delegate to each specialist, then combine
their results into one reply. Pass each specialist everything it needs —
it cannot see the chat history. Don't mention internal agent names to the user.`,
  model: SUPERVISOR_MODEL,
  agents: { researchAgent, supportAgent, codeAgent },
  workflows: { summarizeWorkflow },
  memory,
  defaultOptions: { maxSteps: 10 },
});
