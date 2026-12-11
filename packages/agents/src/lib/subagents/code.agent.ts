import { Agent } from '@mastra/core/agent';
import { SUBAGENT_MODEL } from '../config.js';

export const codeAgent = new Agent({
  id: 'code-agent',
  name: 'Code Assistant',
  description:
    'Writes, explains, reviews and debugs code snippets. Use for any programming question.',
  instructions: `You are a senior software engineer.
Give working code in fenced blocks with the language tag. When reviewing, list concrete
problems first (bugs, then risks, then style), each with a fix.`,
  model: SUBAGENT_MODEL,
  defaultOptions: { maxSteps: 3 },
});
