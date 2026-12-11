import { Agent } from '@mastra/core/agent';
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { SUBAGENT_MODEL } from '../config.js';

/**
 * A deterministic, two-step workflow: extract key points, then write a summary
 * in the requested format. The supervisor can call it as the
 * `workflow-summarizeWorkflow` tool.
 */
const writer = new Agent({
  id: 'summary-writer',
  name: 'Summary Writer',
  instructions: 'You condense text faithfully. Never add facts that are not in the source.',
  model: SUBAGENT_MODEL,
});

const extractKeyPoints = createStep({
  id: 'extract-key-points',
  inputSchema: z.object({
    text: z.string(),
    format: z.enum(['bullets', 'paragraph', 'tldr']).default('bullets'),
  }),
  outputSchema: z.object({ keyPoints: z.array(z.string()), format: z.string() }),
  execute: async ({ inputData }) => {
    const res = await writer.generate(
      `List the 3-7 most important points in this text, one per line, no numbering:\n\n${inputData.text}`,
    );
    const keyPoints = res.text
      .split('\n')
      .map((l) => l.replace(/^[-*•\s]+/, '').trim())
      .filter(Boolean);
    return { keyPoints, format: inputData.format };
  },
});

const writeSummary = createStep({
  id: 'write-summary',
  inputSchema: z.object({ keyPoints: z.array(z.string()), format: z.string() }),
  outputSchema: z.object({ summary: z.string() }),
  execute: async ({ inputData }) => {
    const style =
      inputData.format === 'paragraph'
        ? 'one short paragraph'
        : inputData.format === 'tldr'
          ? 'a single TL;DR sentence'
          : 'a bulleted list';
    const res = await writer.generate(
      `Write ${style} from these key points:\n${inputData.keyPoints.join('\n')}`,
    );
    return { summary: res.text };
  },
});

export const summarizeWorkflow = createWorkflow({
  id: 'summarize-workflow',
  description:
    'Summarizes a long piece of text the user provides. Input: the full text and a format (bullets, paragraph or tldr).',
  inputSchema: extractKeyPoints.inputSchema,
  outputSchema: writeSummary.outputSchema,
})
  .then(extractKeyPoints)
  .then(writeSummary)
  .commit();
