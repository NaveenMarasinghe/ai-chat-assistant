import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

// Replace with a real vector store / search API.
const ARTICLES = [
  { id: 'kb-1', title: 'Resetting your password', body: 'Go to Settings → Security → Reset password. A link is emailed and valid for 30 minutes.' },
  { id: 'kb-2', title: 'Refund policy', body: 'Refunds are available within 30 days of purchase for unused items. Processing takes 5–7 business days.' },
  { id: 'kb-3', title: 'Shipping times', body: 'Standard shipping takes 3–5 business days; express takes 1–2 business days.' },
  { id: 'kb-4', title: 'API rate limits', body: 'Free plan: 60 requests/minute. Pro plan: 600 requests/minute. Exceeding returns HTTP 429.' },
];

export const searchKnowledgeBaseTool = createTool({
  id: 'search-knowledge-base',
  description: 'Search the internal knowledge base for articles matching a query.',
  inputSchema: z.object({ query: z.string().describe('Keywords to search for') }),
  outputSchema: z.object({
    results: z.array(z.object({ id: z.string(), title: z.string(), body: z.string() })),
  }),
  execute: async ({ query }) => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const results = ARTICLES.filter((a) =>
      terms.some((t) => `${a.title} ${a.body}`.toLowerCase().includes(t)),
    );
    return { results };
  },
});
