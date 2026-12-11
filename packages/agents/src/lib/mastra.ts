import { Mastra } from '@mastra/core/mastra';
import { codeAgent, researchAgent, supportAgent } from './subagents/index.js';
import { memory, storage, supervisorAgent } from './supervisor.agent.js';
import { summarizeWorkflow } from './workflows/summarize.workflow.js';

export const mastra = new Mastra({
  agents: { supervisorAgent, researchAgent, supportAgent, codeAgent },
  workflows: { summarizeWorkflow },
  storage,
});

export { memory };
