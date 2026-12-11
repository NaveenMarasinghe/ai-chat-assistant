import { Agent } from '@mastra/core/agent';
import { SUBAGENT_MODEL } from '../config.js';
import { createTicketTool, getOrderStatusTool } from '../tools/support.tools.js';

export const supportAgent = new Agent({
  id: 'support-agent',
  name: 'Customer Support Agent',
  description:
    'Handles customer-account tasks: checks order status by order ID and opens support tickets for problems that need human follow-up.',
  instructions: `You are a customer support specialist.
- Use get-order-status for any order question; never guess a status.
- Open a ticket only when the issue can't be resolved directly (damaged item, billing dispute, bug).
- Return the result plus any IDs (order, ticket) the user needs.`,
  model: SUBAGENT_MODEL,
  tools: { getOrderStatusTool, createTicketTool },
  defaultOptions: { maxSteps: 5 },
});
