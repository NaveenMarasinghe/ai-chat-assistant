/**
 * Central model configuration. Mastra's model router reads ANTHROPIC_API_KEY
 * for any `anthropic/*` model string.
 */
export const SUPERVISOR_MODEL =
  process.env['SUPERVISOR_MODEL'] ?? 'anthropic/claude-opus-5-5';

export const SUBAGENT_MODEL =
  process.env['SUBAGENT_MODEL'] ?? 'anthropic/claude-opus-5-5';

export const STORAGE_URL = process.env['MASTRA_DB_URL'] ?? 'file:./mastra.db';
