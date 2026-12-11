import { Agent } from '@mastra/core/agent';
import { SUBAGENT_MODEL } from '../config.js';
import { searchKnowledgeBaseTool } from '../tools/knowledge-base.tool.js';

export const researchAgent = new Agent({
  id: 'research-agent',
  name: 'Research Agent',
  description:
    'Answers factual and product questions by searching the internal knowledge base. Returns concise findings with article IDs as sources.',
  instructions: `You are a research specialist.
Search the knowledge base before answering. Report only what the articles support,
cite article IDs in brackets (e.g. [kb-2]), and say plainly when nothing relevant was found.`,
  model: SUBAGENT_MODEL,
  tools: { searchKnowledgeBaseTool },
  defaultOptions: { maxSteps: 5 },
});
