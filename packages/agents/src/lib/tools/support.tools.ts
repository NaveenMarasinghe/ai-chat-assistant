import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

// In-memory stand-ins for your order system and ticketing system.
const ORDERS: Record<string, { status: string; eta: string }> = {
  'ORD-1001': { status: 'shipped', eta: '2 days' },
  'ORD-1002': { status: 'processing', eta: '5 days' },
  'ORD-1003': { status: 'delivered', eta: '—' },
};
const tickets: Array<{ id: string; subject: string; priority: string }> = [];

export const getOrderStatusTool = createTool({
  id: 'get-order-status',
  description: 'Look up the current status and ETA of a customer order by order ID (e.g. ORD-1001).',
  inputSchema: z.object({ orderId: z.string() }),
  outputSchema: z.object({
    found: z.boolean(),
    orderId: z.string(),
    status: z.string().optional(),
    eta: z.string().optional(),
  }),
  execute: async ({ orderId }) => {
    const order = ORDERS[orderId.toUpperCase()];
    return order ? { found: true, orderId, ...order } : { found: false, orderId };
  },
});

export const createTicketTool = createTool({
  id: 'create-support-ticket',
  description: 'Open a support ticket for issues that need a human follow-up.',
  inputSchema: z.object({
    subject: z.string(),
    description: z.string(),
    priority: z.enum(['low', 'medium', 'high']),
  }),
  outputSchema: z.object({ ticketId: z.string() }),
  execute: async ({ subject, priority }) => {
    const id = `TCK-${(tickets.length + 1).toString().padStart(4, '0')}`;
    tickets.push({ id, subject, priority });
    return { ticketId: id };
  },
});
